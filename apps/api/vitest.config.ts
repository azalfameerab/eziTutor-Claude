import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';
import { WORKERS } from './test/database.js';

export default defineConfig({
  // swc keeps the decorator metadata that Nest needs.
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/setup.ts'],
    setupFiles: ['test/env.ts'],
    maxWorkers: WORKERS,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: 'test',
      REDIS_URL: '',
      STORAGE_DRIVER: 'local',
      SMS_DRIVER: 'console',
      EMAIL_DRIVER: 'console',
      JWT_SECRET: 'test-only-secret-test-only-secret-test',
      CODE_SECRET: 'test-only-secret-test-only-secret-code',
      ENCRYPTION_KEY: 'ab'.repeat(32),
      API_URL: 'http://localhost:4000',
    },
  },
});
