import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function iniciar() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'warn', 'error'] });
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  // o ALB fica na frente; confiar no X-Forwarded-For para obter o IP real
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  const porta = Number(process.env.PORT ?? 3001);
  await app.listen(porta, '0.0.0.0');
}

void iniciar();
