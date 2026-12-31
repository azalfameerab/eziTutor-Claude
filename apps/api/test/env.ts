import { databaseUrl } from './database.js';

process.env.DATABASE_URL = databaseUrl(process.env.VITEST_POOL_ID ?? 1);
