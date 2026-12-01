import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { ChildPasswordChange, NewChild } from '@curiosia/contracts';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Accounts } from '../accounts/accounts';
import { ZodBody, studentBirthYear } from '../common/validation';
import { GuardianService } from './guardian.service';

/** Same rule as the Cognito user pool: 8+ characters with lowercase letters and numbers. */
const password = z
  .string()
  .min(8)
  .max(128)
  .regex(/[a-z]/, 'needs a lowercase letter')
  .regex(/\d/, 'needs a number');

const newChild = z.object({
  name: z.string().trim().min(2).max(80),
  birthYear: studentBirthYear,
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9.]{2,19}$/, '3 to 20 lowercase letters, numbers or dots'),
  password,
  // LGPD art. 14: no account for a child without the guardian's explicit consent
  consent: z.literal(true),
}) satisfies z.ZodType<NewChild, unknown>;

const passwordChange = z.object({ password }) satisfies z.ZodType<ChildPasswordChange>;

const uuid = new ParseUUIDPipe({ version: '4' });

/** Family portal: /api/guardian/... */
@Controller('guardian')
@UseGuards(AuthGuard)
@Roles('guardian')
export class GuardianController {
  constructor(
    private readonly accounts: Accounts,
    private readonly guardian: GuardianService,
  ) {}

  @Get('children')
  async list(@Req() req: AuthenticatedRequest) {
    return this.guardian.listChildren(await this.accounts.current(req.user));
  }

  @Post('children')
  async create(@Req() req: AuthenticatedRequest, @Body(new ZodBody(newChild)) body: NewChild) {
    return this.guardian.createChild(await this.accounts.current(req.user), body);
  }

  @Get('children/:id')
  async get(@Req() req: AuthenticatedRequest, @Param('id', uuid) id: string) {
    return this.guardian.getChild(await this.accounts.current(req.user), id);
  }

  @Post('children/:id/password')
  @HttpCode(204)
  async setPassword(
    @Req() req: AuthenticatedRequest,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(passwordChange)) body: ChildPasswordChange,
  ) {
    await this.guardian.setChildPassword(await this.accounts.current(req.user), id, body.password);
  }
}
