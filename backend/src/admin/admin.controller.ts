import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { NewAdult, NewSchool } from '@curiosia/contracts';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Accounts } from '../accounts/accounts';
import { ZodBody } from '../common/validation';
import { AdminService } from './admin.service';

const newSchool = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  status: z.enum(['pilot', 'active', 'paused']),
  contactEmail: z.email().max(200),
}) satisfies z.ZodType<NewSchool>;

const newAdult = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(200).transform((e) => e.toLowerCase()),
  role: z.enum(['guardian', 'teacher', 'admin']),
  schoolId: z.uuid().optional(),
}) satisfies z.ZodType<NewAdult, unknown>;

/** Back office: /api/admin/... */
@Controller('admin')
@UseGuards(AuthGuard)
@Roles('admin')
export class AdminController {
  constructor(
    private readonly accounts: Accounts,
    private readonly admin: AdminService,
  ) {}

  @Get('overview')
  async overview(@Req() req: AuthenticatedRequest) {
    await this.accounts.current(req.user);
    return this.admin.overview();
  }

  @Get('schools')
  async schools(@Req() req: AuthenticatedRequest) {
    await this.accounts.current(req.user);
    return this.admin.listSchools();
  }

  @Post('schools')
  async createSchool(@Req() req: AuthenticatedRequest, @Body(new ZodBody(newSchool)) body: NewSchool) {
    await this.accounts.current(req.user);
    return this.admin.createSchool(body);
  }

  @Get('users')
  async users(@Req() req: AuthenticatedRequest) {
    await this.accounts.current(req.user);
    return this.admin.listUsers();
  }

  @Post('users')
  async invite(@Req() req: AuthenticatedRequest, @Body(new ZodBody(newAdult)) body: NewAdult) {
    await this.accounts.current(req.user);
    return this.admin.inviteAdult(body);
  }
}
