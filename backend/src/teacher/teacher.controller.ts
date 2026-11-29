import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { NewClassroom, NewClassroomStudent } from '@curiosia/contracts';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Accounts } from '../accounts/accounts';
import { ZodBody, studentBirthYear } from '../common/validation';
import { TeacherService } from './teacher.service';

const newClassroom = z.object({
  name: z.string().trim().min(2).max(60),
  grade: z.string().trim().min(2).max(40),
  courseId: z.string().min(1).max(60),
  schoolId: z.uuid().optional(),
}) satisfies z.ZodType<NewClassroom>;

const newStudent = z.object({
  name: z.string().trim().min(2).max(80),
  birthYear: studentBirthYear,
}) satisfies z.ZodType<NewClassroomStudent>;

const uuid = new ParseUUIDPipe({ version: '4' });

/** Teacher portal: /api/teacher/... */
@Controller('teacher')
@UseGuards(AuthGuard)
@Roles('teacher')
export class TeacherController {
  constructor(
    private readonly accounts: Accounts,
    private readonly teacher: TeacherService,
  ) {}

  @Get('classrooms')
  async list(@Req() req: AuthenticatedRequest) {
    return this.teacher.listClassrooms(await this.accounts.current(req.user));
  }

  @Post('classrooms')
  async create(@Req() req: AuthenticatedRequest, @Body(new ZodBody(newClassroom)) body: NewClassroom) {
    return this.teacher.createClassroom(await this.accounts.current(req.user), body);
  }

  @Get('classrooms/:id')
  async get(@Req() req: AuthenticatedRequest, @Param('id', uuid) id: string) {
    return this.teacher.getClassroom(await this.accounts.current(req.user), id);
  }

  /** Creates the student's account (Cognito + database) and returns the temporary password, once. */
  @Post('classrooms/:id/students')
  async addStudent(
    @Req() req: AuthenticatedRequest,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(newStudent)) body: NewClassroomStudent,
  ) {
    return this.teacher.addStudent(await this.accounts.current(req.user), id, body);
  }

  @Post('classrooms/:id/students/:studentId/password')
  @HttpCode(200)
  async resetPassword(
    @Req() req: AuthenticatedRequest,
    @Param('id', uuid) id: string,
    @Param('studentId', uuid) studentId: string,
  ) {
    return this.teacher.resetStudentPassword(await this.accounts.current(req.user), id, studentId);
  }
}
