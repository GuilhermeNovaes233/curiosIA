import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { MeController } from './auth/me.controller';
import { CognitoVerifier } from './auth/cognito-verifier';
import { AuthGuard } from './auth/auth.guard';
import { DatabaseModule } from './database/database';
import { CourseCatalog } from './courses/catalog';
import { Accounts } from './accounts/accounts';
import { AccountFactory } from './accounts/account-factory';
import { IDENTITY_PROVIDER } from './identity/identity-provider';
import { CognitoIdentityProvider } from './identity/cognito-identity-provider';
import { TeacherController } from './teacher/teacher.controller';
import { TeacherService } from './teacher/teacher.service';
import { StudentController } from './student/student.controller';
import { StudentService } from './student/student.service';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { GuardianController } from './guardian/guardian.controller';
import { GuardianService } from './guardian/guardian.service';

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController, MeController, TeacherController, StudentController, GuardianController, AdminController],
  providers: [
    CognitoVerifier,
    AuthGuard,
    CourseCatalog,
    { provide: IDENTITY_PROVIDER, useClass: CognitoIdentityProvider },
    Accounts,
    AccountFactory,
    TeacherService,
    StudentService,
    GuardianService,
    AdminService,
  ],
})
export class AppModule {}
