import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { applyDecorators, type ExecutionContext } from '@nestjs/common';
import { SkipThrottle, Throttle, type ThrottlerModuleOptions } from '@nestjs/throttler';
import { normalizePhone } from '@ezitutor/contracts';
import type { Request } from 'express';
import { config } from '../config.js';
import { safeEqual } from './crypto.js';

const MINUTE = 60_000;
const isTest = config.NODE_ENV === 'test';
const scale = isTest ? 1000 : 1;

function account(req: Request): string | null {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const value = body.identifier ?? body.phone;
  return typeof value === 'string' ? (normalizePhone(value) ?? value.trim().toLowerCase()) : null;
}

const isWebsiteServer = (ctx: ExecutionContext) => {
  const key = ctx.switchToHttp().getRequest<Request>().headers['x-internal-key'];
  return (
    !!config.INTERNAL_API_KEY && typeof key === 'string' && safeEqual(key, config.INTERNAL_API_KEY)
  );
};

export const throttlerOptions: ThrottlerModuleOptions = {
  storage: config.REDIS_URL ? new ThrottlerStorageRedisService(config.REDIS_URL) : undefined,
  throttlers: [
    { name: 'default', ttl: MINUTE, limit: 300 * scale, skipIf: isWebsiteServer },
    {
      // Slows password and code guessing against one account, from any address.
      name: 'account',
      ttl: 15 * MINUTE,
      limit: 10 * scale,
      getTracker: (req) => `account:${account(req as Request)}`,
      skipIf: (ctx) => account(ctx.switchToHttp().getRequest<Request>()) === null,
    },
  ],
};

/** Strict per-address limit for login, codes and public forms. */
export const StrictLimit = (perMinute = 10) =>
  applyDecorators(Throttle({ default: { ttl: MINUTE, limit: perMinute * scale } }));
export { SkipThrottle };
