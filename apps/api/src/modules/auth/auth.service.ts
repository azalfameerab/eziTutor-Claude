import { Injectable } from '@nestjs/common';
import type { AuthResult, Me } from '@ezitutor/contracts';
import { slugify } from '@ezitutor/core';
import { hash, verify } from '@node-rs/argon2';
import { randomBytes } from 'node:crypto';
import type { AuthUser } from '../../common/auth.js';
import { AppError, isUniqueViolation } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { findByIdentifier, IdentityService } from '../users/identity.service.js';
import { toMe } from '../users/me.mapper.js';
import type { LoginDto, OtpVerifyDto, RegisterDto, ResetPasswordDto } from './auth.dto.js';
import { CodesService } from './codes.service.js';
import { SessionsService } from './sessions.service.js';

export const hashPassword = (password: string) => hash(password); // argon2id by default
/** Checked when no account exists, so timing does not reveal it. */
const decoy = hashPassword(randomBytes(16).toString('hex'));

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly codes: CodesService,
    private readonly sessions: SessionsService,
    private readonly identity: IdentityService,
  ) {}

  async register(dto: RegisterDto, userAgent?: string): Promise<AuthResult> {
    await this.identity.claim(dto);
    const passwordHash = await hashPassword(dto.password);
    try {
      const user = await this.prisma.user.create({
        data: {
          role: dto.role,
          name: dto.name,
          phone: dto.phone,
          email: dto.email,
          passwordHash,
          ...(dto.role === 'PARENT'
            ? { parent: { create: {} } }
            : {
                tutor: {
                  create: {
                    name: dto.name,
                    slug: `${slugify(dto.name) || 'tutor'}-${randomBytes(4).toString('hex')}`,
                    private: { create: {} },
                  },
                },
              }),
        },
      });
      await this.codes.send(dto.phone, 'VERIFY_PHONE').catch(() => undefined);
      return this.sessions.create(user, userAgent);
    } catch (e) {
      if (isUniqueViolation(e))
        throw new AppError('CONFLICT', 'This phone number or email already has an account');
      throw e;
    }
  }

  async login(dto: LoginDto, userAgent?: string): Promise<AuthResult> {
    const user = await findByIdentifier(this.prisma, dto.identifier);
    const valid = await verify(user?.passwordHash ?? (await decoy), dto.password);
    if (!user?.passwordHash || !valid)
      throw new AppError('INVALID_CREDENTIALS', 'Wrong login details');
    if (user.status !== 'ACTIVE')
      throw new AppError('ACCOUNT_SUSPENDED', 'This account is suspended');
    return this.sessions.create(user, userAgent);
  }

  /** Gives the same answer whether or not the number has an account. */
  async requestOtp(phone: string) {
    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (user?.status === 'ACTIVE' && user.role !== 'ADMIN') await this.sendQuietly(phone, 'LOGIN');
  }

  async verifyOtp(dto: OtpVerifyDto, userAgent?: string): Promise<AuthResult> {
    await this.codes.consume(dto.phone, 'LOGIN', dto.code);
    let user = await this.prisma.user.findUniqueOrThrow({ where: { phone: dto.phone } });
    if (user.status !== 'ACTIVE')
      throw new AppError('ACCOUNT_SUSPENDED', 'This account is suspended');
    if (!user.phoneVerifiedAt) {
      // First proof of ownership. Someone else may have registered this number,
      // so their password and sessions must stop working.
      await this.sessions.revokeAll(user.id);
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { phoneVerifiedAt: new Date(), passwordHash: null },
      });
    }
    return this.sessions.create(user, userAgent);
  }

  async sendPhoneCode(auth: AuthUser) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.id } });
    if (user.phone && !user.phoneVerifiedAt) await this.codes.send(user.phone, 'VERIFY_PHONE');
  }

  async verifyPhone(auth: AuthUser, code: string): Promise<Me> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.id } });
    if (!user.phone) throw new AppError('CODE_INVALID', 'Add a phone number first');
    if (user.phoneVerifiedAt) return toMe(user);
    await this.codes.consume(user.phone, 'VERIFY_PHONE', code);
    return this.markVerified(user.id, { phone: user.phone });
  }

  async sendEmailCode(auth: AuthUser) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.id } });
    if (user.email && !user.emailVerifiedAt) await this.codes.send(user.email, 'VERIFY_EMAIL');
  }

  async verifyEmail(auth: AuthUser, code: string): Promise<Me> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.id } });
    if (!user.email) throw new AppError('CODE_INVALID', 'Add an email first');
    if (user.emailVerifiedAt) return toMe(user);
    await this.codes.consume(user.email, 'VERIFY_EMAIL', code);
    return this.markVerified(user.id, { email: user.email });
  }

  /** The where clause keeps a changed phone or email from being marked by an old code. */
  private async markVerified(id: string, target: { phone: string } | { email: string }) {
    const now = new Date();
    const { count } = await this.prisma.user.updateMany({
      where: { id, ...target },
      data: 'phone' in target ? { phoneVerifiedAt: now } : { emailVerifiedAt: now },
    });
    if (!count) throw new AppError('CODE_INVALID', 'This code is wrong or has expired');
    return toMe(await this.prisma.user.findUniqueOrThrow({ where: { id } }));
  }

  async forgotPassword(identifier: string) {
    const user = await findByIdentifier(this.prisma, identifier);
    if (user?.status !== 'ACTIVE') return;
    // An unconfirmed email may belong to someone else, so it cannot reset a password.
    if (identifier.includes('@') && !user.emailVerifiedAt) return;
    await this.sendQuietly(identifier, 'RESET_PASSWORD');
  }

  async resetPassword(dto: ResetPasswordDto) {
    await this.codes.consume(dto.identifier, 'RESET_PASSWORD', dto.code);
    const user = await findByIdentifier(this.prisma, dto.identifier);
    if (!user) throw new AppError('CODE_INVALID', 'This code is wrong or has expired');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(dto.password),
        ...(!dto.identifier.includes('@') &&
          !user.phoneVerifiedAt && { phoneVerifiedAt: new Date() }),
      },
    });
    await this.sessions.revokeAll(user.id);
  }

  /** A cooldown error would reveal that the account exists. */
  private async sendQuietly(target: string, purpose: 'LOGIN' | 'RESET_PASSWORD') {
    try {
      await this.codes.send(target, purpose);
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
    }
  }
}
