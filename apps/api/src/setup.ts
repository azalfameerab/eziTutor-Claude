import { createRequire } from 'node:module';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from '@ezitutor/nest-addons';
import { API_PREFIX, config } from './config.js';

// Vercel only ships files it sees in the code. The API documentation page needs these.
const require = createRequire(import.meta.url);
require.resolve('swagger-ui-dist/swagger-ui-bundle.js');
require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js');
require.resolve('swagger-ui-dist/swagger-ui.css');
require.resolve('swagger-ui-dist/favicon-32x32.png');

/** Shared by main.ts and the tests. */
export function setupApp(app: NestExpressApplication) {
  app.set('trust proxy', config.TRUST_PROXY);
  app.setGlobalPrefix(API_PREFIX, { exclude: ['health'] });
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: { directives: { 'script-src': ["'self'", "'unsafe-inline'"] } },
    }),
  );
  app.use(cookieParser());
  app.enableCors({ origin: config.CORS_ORIGINS, credentials: true, maxAge: 600 });
  app.enableShutdownHooks();

  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('eziTutor API')
      .setDescription(
        'Used by the website and the mobile app. Errors look like { code, message, fields? }. ' +
          'Contact details are only returned by request endpoints, following the contact policy.',
      )
      .setVersion('1')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(doc), {
    jsonDocumentUrl: 'api/docs.json',
  });
}
