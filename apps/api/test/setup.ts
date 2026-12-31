import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { databaseUrl, WORKERS } from './database.js';

/** Creates one database per worker if needed and applies migrations. */
export default async function setup() {
  await Promise.all(
    Array.from({ length: WORKERS }, (_, i) =>
      promisify(exec)('pnpm exec prisma migrate deploy', {
        env: { ...process.env, DATABASE_URL: databaseUrl(i + 1) },
      }),
    ),
  );
}
