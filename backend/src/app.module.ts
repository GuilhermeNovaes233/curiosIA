import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { MeController } from './auth/me.controller';
import { CognitoVerifier } from './auth/cognito-verifier';
import { AuthGuard } from './auth/auth.guard';
import { DatabaseModule } from './database/database';

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController, MeController],
  providers: [CognitoVerifier, AuthGuard],
})
export class AppModule {}
