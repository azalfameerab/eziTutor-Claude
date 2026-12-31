import { existsSync } from 'node:fs';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

// On Vercel the website and the API share one address, which Vercel tells us.
if (process.env.VERCEL) {
  // Addresses copied from .env.example do not work there.
  for (const key of ['WEB_URL', 'API_URL', 'CORS_ORIGINS'])
    if (process.env[key]?.includes('//localhost')) delete process.env[key];
  const { VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL, VERCEL_URL } = process.env;
  const host =
    (VERCEL_ENV === 'production' ? VERCEL_PROJECT_PRODUCTION_URL : VERCEL_BRANCH_URL) || VERCEL_URL;
  if (host) {
    process.env.WEB_URL ||= `https://${host}`;
    process.env.API_URL ||= process.env.WEB_URL;
    process.env.CORS_ORIGINS ||= process.env.WEB_URL;
  }
  if (!Number(process.env.TRUST_PROXY)) process.env.TRUST_PROXY = '1';
}

// A test site that needs only a database and secrets. Real drivers can still be set one by one.
if (process.env.TRIAL_MODE === 'true') {
  process.env.SMS_DRIVER ||= 'console';
  process.env.EMAIL_DRIVER ||= 'console';
  if (process.env.STORAGE_DRIVER !== 's3' && process.env.NODE_ENV === 'production')
    process.env.STORAGE_DRIVER = 'off';
}

const optional = z
  .string()
  .optional()
  .transform((v) => v || undefined);

const secret = z.string({ error: 'is missing' }).min(32, 'must have at least 32 characters');

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    TRIAL_MODE: z.enum(['true', 'false', '']).default('false'),
    PORT: z.coerce.number().default(4000),
    API_URL: z.url().default('http://localhost:4000'),
    WEB_URL: z.url().default('http://localhost:3000'),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:3000')
      .transform((v) => v.split(',').map((s) => s.trim())),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    DATABASE_URL: z
      .string({ error: 'is missing' })
      .regex(
        /^postgres(ql)?:\/\//,
        'must start with postgresql:// (no quotes or "psql" before it)',
      ),
    REDIS_URL: optional,
    JWT_SECRET: secret,
    CODE_SECRET: secret,
    ENCRYPTION_KEY: z
      .string({ error: 'is missing' })
      .regex(/^[0-9a-f]{64}$/i, 'must be 64 hex characters'),
    INTERNAL_API_KEY: optional,
    CRON_SECRET: optional,
    STORAGE_DRIVER: z.enum(['local', 's3', 'off']).default('local'),
    S3_ENDPOINT: optional,
    S3_REGION: z.string().default('us-east-1'),
    S3_ACCESS_KEY_ID: optional,
    S3_SECRET_ACCESS_KEY: optional,
    S3_PRIVATE_BUCKET: optional,
    S3_PUBLIC_BUCKET: optional,
    S3_PUBLIC_URL: optional,
    SMS_DRIVER: z.enum(['console', 'webhook']).default('console'),
    SMS_WEBHOOK_URL: optional,
    SMS_WEBHOOK_TOKEN: optional,
    EMAIL_DRIVER: z.enum(['console', 'smtp']).default('console'),
    SMTP_URL: optional,
    EMAIL_FROM: z.string().default('eziTutor <no-reply@example.com>'),
  })
  .superRefine((c, ctx) => {
    const need = (key: keyof typeof c) => {
      if (!c[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'is required' });
    };
    if (c.STORAGE_DRIVER === 's3') {
      need('S3_PRIVATE_BUCKET');
      need('S3_PUBLIC_BUCKET');
      need('S3_PUBLIC_URL');
      if (c.S3_PRIVATE_BUCKET === c.S3_PUBLIC_BUCKET)
        ctx.addIssue({
          code: 'custom',
          path: ['S3_PUBLIC_BUCKET'],
          message: 'must differ from S3_PRIVATE_BUCKET',
        });
    }
    if (c.SMS_DRIVER === 'webhook') need('SMS_WEBHOOK_URL');
    if (c.EMAIL_DRIVER === 'smtp') need('SMTP_URL');
    if (c.NODE_ENV === 'production') {
      const bad = (path: string, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });
      if (c.STORAGE_DRIVER === 'local') bad('STORAGE_DRIVER', 'must be s3 in production');
      const trial = c.TRIAL_MODE === 'true';
      if (c.STORAGE_DRIVER === 'off' && !trial) bad('STORAGE_DRIVER', 'must be s3 in production');
      if (c.SMS_DRIVER === 'console' && !trial)
        bad('SMS_DRIVER', 'console would print login codes to logs');
      if (c.EMAIL_DRIVER === 'console' && !trial)
        bad('EMAIL_DRIVER', 'console would print codes to logs');
      for (const key of ['JWT_SECRET', 'CODE_SECRET', 'INTERNAL_API_KEY'] as const)
        if (c[key]?.startsWith('dev-')) bad(key, 'still has the example value');
      if (c.ENCRYPTION_KEY.startsWith('0001020304'))
        bad('ENCRYPTION_KEY', 'still has the example value');
    }
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
  throw new Error(`Wrong API settings:\n${lines.join('\n')}`);
}
export const config = parsed.data;
export const isProduction = config.NODE_ENV === 'production';
export const API_PREFIX = 'api/v1';
