import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { fileURLToPath } from 'node:url';

// On Vercel the website and the API share one address, so no public settings are needed.
const { VERCEL, VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL, VERCEL_URL } =
  process.env;
const vercelHost =
  (VERCEL_ENV === 'production' ? VERCEL_PROJECT_PRODUCTION_URL : VERCEL_BRANCH_URL) || VERCEL_URL;
/** A setting, unless it is empty or an address copied from .env.example. */
const own = (value?: string) => (value?.includes('//localhost') ? undefined : value) || undefined;
const vercelEnv: Record<string, string> =
  VERCEL && vercelHost
    ? {
        NEXT_PUBLIC_SITE_URL: own(process.env.NEXT_PUBLIC_SITE_URL) ?? `https://${vercelHost}`,
        NEXT_PUBLIC_API_URL: own(process.env.NEXT_PUBLIC_API_URL) ?? '/api/v1',
      }
    : {};

const nextConfig: NextConfig = {
  // Set by the Dockerfile. Makes a small folder with only the files the server needs.
  output: process.env.NEXT_STANDALONE ? 'standalone' : undefined,
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  env: vercelEnv,
  poweredByHeader: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
        },
      ],
    },
  ],
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
