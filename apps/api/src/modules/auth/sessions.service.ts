import { Injectable } from '@nestjs/common';
import type { AuthResult } from '@ezitutor/contracts';
import { randomBytes } from 'node:crypto';
import { ACCESS_TOKEN_SECONDS, signAccessToken } from '../../common/auth.js';
import { safeEqual, sha256 } from '../../common/crypto.js';
import { AppError } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { User } from '../../generated/prisma/client.js';
import { toMe } from '../users/me.mapper.js';

export const REFRESH_DAYS = 30;
const GRACE_MS = 30_000;
const newSecret = () => randomBytes(32).toString('base64url');
const refreshExpiry = () => new Date(Date.now() + REFRESH_DAYS * 86_400_000);

/** Refresh tokens look like "<sessionId>.<secret>" and change on every use. */
@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: User, userAgent?: string): Promise<AuthResult> {
    const secret = newSecret();
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: sha256(secret),
        userAgent: userAgent?.slice(0, 300),
        expiresAt: refreshExpiry(),
      },
    });
    return this.result(user, session.id, `${session.id}.${secret}`);
  }

  async refresh(token: string | undefined, isWeb: boolean): Promise<AuthResult> {
    const denied = new AppError('UNAUTHENTICATED', 'Please log in again');
    const [sessionId, secret] = (token ?? '').split('.');
    if (!sessionId || !secret || !/^[0-9a-f-]{36}$/.test(sessionId)) throw denied;
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) throw denied;
    if (session.user.status !== 'ACTIVE')
      throw new AppError('ACCOUNT_SUSPENDED', 'This account is suspended');

    const hash = sha256(secret);
    const isCurrent = safeEqual(hash, session.refreshTokenHash);
    const isPrevious = !!session.previousTokenHash && safeEqual(hash, session.previousTokenHash);
    const inGrace = Date.now() - session.rotatedAt.getTime() < GRACE_MS;

    if (!isCurrent && !(isPrevious && inGrace)) {
      // An old token used again means it was copied: end the session for everyone holding it.
      if (isPrevious) await this.revoke(session.id);
      throw denied;
    }
    // Two browser tabs refreshed together. The browser already has the newer cookie.
    if (!isCurrent && isWeb) return this.result(session.user, session.id);

    const next = newSecret();
    const rotated = await this.prisma.session.updateMany({
      where: { id: session.id, refreshTokenHash: session.refreshTokenHash, revokedAt: null },
      data: {
        refreshTokenHash: sha256(next),
        // Keep the retried token valid if a phone lost the last response.
        previousTokenHash: hash,
        ...(isCurrent && { rotatedAt: new Date() }),
        expiresAt: refreshExpiry(),
      },
    });
    if (!rotated.count) {
      if (isWeb) return this.result(session.user, session.id);
      throw denied;
    }
    return this.result(session.user, session.id, `${session.id}.${next}`);
  }

  async revoke(sessionId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAll(userId: string) {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async result(user: User, sessionId: string, refreshToken?: string): Promise<AuthResult> {
    return {
      accessToken: await signAccessToken(user.id, sessionId),
      expiresIn: ACCESS_TOKEN_SECONDS,
      ...(refreshToken && { refreshToken }),
      user: toMe(user),
    };
  }
}
