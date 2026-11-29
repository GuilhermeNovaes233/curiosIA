import { SetMetadata } from '@nestjs/common';
import type { Role } from '@curiosia/contracts';

export const ROLES_KEY = 'roles';

/** Restricts a route to one or more roles. Without it, any signed-in user is allowed. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
