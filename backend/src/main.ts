import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Database } from './database/database';
import { runMigrations } from './database/migrate';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'warn', 'error'] });
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  // The ALB sits in front of the app: trust X-Forwarded-For to get the real client IP
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Bring the schema up to date before accepting requests. If it fails, the task
  // stops and ECS keeps the previous version running.
  const database = app.get(Database);
  if (database.pool && process.env.DB_MIGRATE_ON_START !== 'false') {
    await runMigrations(database.pool);
    Logger.log('Database migrations up to date', 'Database');
  }

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
}

bootstrap().catch((error: unknown) => {
  Logger.error(error instanceof Error ? error.message : String(error), undefined, 'Bootstrap');
  process.exit(1);
});
