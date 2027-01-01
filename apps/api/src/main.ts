import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { config } from './config.js';
import { setupApp } from './setup.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
setupApp(app);
await app.init();
// Not awaited: Vercel takes over the server at this point, so on Vercel this never resolves.
void app.listen(config.PORT).then(() => {
  new Logger('eziTutor').log(`API ready on port ${config.PORT}. Docs: ${config.API_URL}/api/docs`);
});
