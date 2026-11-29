import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard';
import { Roles } from './roles.decorator';

@Controller('me')
@UseGuards(AuthGuard)
export class MeController {
  /** The signed-in user: GET /api/me */
  @Get()
  me(@Req() req: AuthenticatedRequest) {
    return req.user;
  }

  /** Example of an adults-only route: GET /api/me/dashboard */
  @Get('dashboard')
  @Roles('guardian', 'teacher', 'admin')
  dashboard(@Req() req: AuthenticatedRequest) {
    return { message: `Hello, ${req.user.username}` };
  }
}
