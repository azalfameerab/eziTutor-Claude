import {
  createParamDecorator,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@ezitutor/contracts';
import type { Request } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import { config } from '../config.js';
import { AppError } from './errors.js';
import { PrismaService } from './prisma.service.js';

export interface AuthUser {
  id: string;
  role: Role;
  sessionId: string;
}
type AuthRequest = Request & { user?: AuthUser };

const IS_PUBLIC = 'isPublic';
const ROLES = 'roles';
/** Every route needs a login unless it is marked @Public(). */
export const Public = () => SetMetadata(IS_PUBLIC, true);
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const user = ctx.switchToHttp().getRequest<AuthRequest>().user;
  if (!user) throw new AppError('UNAUTHENTICATED', 'Please log in');
  return user;
});

export const ACCESS_TOKEN_SECONDS = 15 * 60;
const secret = new TextEncoder().encode(config.JWT_SECRET);

export const signAccessToken = (userId: string, sessionId: string) =>
  new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setIssuer('ezitutor')
    .setExpirationTime(`${ACCESS_TOKEN_SECONDS}s`)
    .sign(secret);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<AuthRequest>();
    req.user = await this.authenticate(req.headers.authorization);

    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, targets);
    if (roles && !roles.includes(req.user.role))
      throw new AppError('FORBIDDEN', 'You cannot do this with your account');
    return true;
  }

  /** Reads the session each time, so logout and suspension work at once. */
  private async authenticate(header?: string): Promise<AuthUser> {
    const denied = new AppError('UNAUTHENTICATED', 'Please log in');
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw denied;
    let sessionId: string;
    try {
      const { payload } = await jwtVerify(token, secret, {
        algorithms: ['HS256'],
        issuer: 'ezitutor',
      });
      sessionId = String(payload.sid);
    } catch {
      throw denied;
    }
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { revokedAt: true, user: { select: { id: true, role: true, status: true } } },
    });
    if (!session || session.revokedAt) throw denied;
    if (session.user.status !== 'ACTIVE')
      throw new AppError('ACCOUNT_SUSPENDED', 'This account is suspended');
    return { id: session.user.id, role: session.user.role, sessionId };
  }
}
