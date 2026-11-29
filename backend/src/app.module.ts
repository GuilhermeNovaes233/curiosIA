import { Module } from '@nestjs/common';
import { SaudeController } from './saude/saude.controller';
import { EuController } from './auth/eu.controller';
import { VerificadorCognito } from './auth/verificador-cognito';
import { LoginGuard } from './auth/login.guard';

@Module({
  controllers: [SaudeController, EuController],
  providers: [VerificadorCognito, LoginGuard],
})
export class AppModule {}
