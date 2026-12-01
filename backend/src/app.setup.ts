import type { INestApplication } from '@nestjs/common';

/** HTTP settings shared by main.ts and the end-to-end tests. */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  // The ALB sits in front of the app: trust X-Forwarded-For to get the real client IP
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  return app;
}
