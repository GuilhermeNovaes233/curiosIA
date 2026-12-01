import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { ProgressEvent } from '@curiosia/contracts';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Accounts } from '../accounts/accounts';
import { ZodBody } from '../common/validation';
import { StudentService } from './student.service';

const id = z.string().min(1).max(80);
const progressEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('discovery'), courseId: id, lessonId: id, discovery: id }),
  z.object({ type: z.literal('completed'), courseId: id, lessonId: id }),
  z.object({ type: z.literal('save'), courseId: id, lessonId: id, state: z.unknown() }),
]) satisfies z.ZodType<ProgressEvent>;

/** Student portal and lesson player: /api/student/... */
@Controller('student')
@UseGuards(AuthGuard)
@Roles('student')
export class StudentController {
  constructor(
    private readonly accounts: Accounts,
    private readonly student: StudentService,
  ) {}

  @Get('me')
  async me(@Req() req: AuthenticatedRequest) {
    return this.student.me(await this.accounts.current(req.user));
  }

  @Post('progress')
  @HttpCode(204)
  async progress(@Req() req: AuthenticatedRequest, @Body(new ZodBody(progressEvent)) body: ProgressEvent) {
    await this.student.recordProgress(await this.accounts.current(req.user), body);
  }
}
