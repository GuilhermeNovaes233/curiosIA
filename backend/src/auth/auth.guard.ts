import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Role } from '@curiosia/contracts';
import { ROLES_KEY } from './roles.decorator';
import { CognitoVerifier, type User } from './cognito-verifier';

export type AuthenticatedRequest = Request & { user: User };

/** Requires a valid token and, when the route asks for it, one of the roles. Fails closed. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly verifier: CognitoVerifier,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!this.verifier.configured) throw new ServiceUnavailableException('Authentication unavailable');

    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException();

    try {
      req.user = await this.verifier.verify(token);
    } catch {
      throw new UnauthorizedException();
    }

    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (required?.length && !required.some((r) => req.user.roles.includes(r))) {
      throw new ForbiddenException();
    }
    return true;
  }
}
