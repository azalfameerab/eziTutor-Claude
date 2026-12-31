import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, it } from 'vitest';
import { config } from '../src/config.js';
import { startApp } from './helpers.js';

let app: NestExpressApplication;
beforeAll(async () => {
  ({ app } = await startApp());
});
afterAll(() => app.close());

it('runs the daily job only with the cron secret', async () => {
  const call = (secret?: string) => {
    const req = request(app.getHttpServer()).get('/api/v1/jobs/daily');
    return secret ? req.set('authorization', `Bearer ${secret}`) : req;
  };
  config.CRON_SECRET = undefined;
  await call('undefined').expect(404);
  config.CRON_SECRET = 'a-secret';
  await call().expect(404);
  await call('wrong').expect(404);
  await call('a-secret').expect(200, { ok: true });
});
