import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  UseGuards,
  type CanActivate,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiExtension,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { UserRole } from '../generated/prisma/enums.js';
import { AccessTokenGuard } from './access-token.guard.js';

export type CurrentPrincipal = {
  id: string;
  email: string;
  role: UserRole;
  status: string;
  createdAt: Date;
};
const ROLES = 'careermatch:roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentPrincipal => {
    const user = context
      .switchToHttp()
      .getRequest<{ user?: CurrentPrincipal }>().user;
    if (!user) throw new UnauthorizedException('Authentication required.');
    return user;
  },
);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    const user = context
      .switchToHttp()
      .getRequest<{ user?: CurrentPrincipal }>().user;
    if (!user) throw new UnauthorizedException('Authentication required.');
    if (roles && !roles.includes(user.role))
      throw new ForbiddenException('Insufficient permissions.');
    return true;
  }
}

/** Ownership must be checked against the owner ID loaded from the database, never request input. */
export function requireOwner(
  user: CurrentPrincipal,
  ownerId: string | null | undefined,
): void {
  if (!ownerId || user.id !== ownerId)
    throw new ForbiddenException('Insufficient permissions.');
}

export function RequireRoles(...roles: UserRole[]) {
  if (!roles.length) throw new Error('At least one role is required.');
  return applyDecorators(
    Roles(...roles),
    UseGuards(AccessTokenGuard, RolesGuard),
    ApiBearerAuth(),
    ApiExtension('x-required-roles', roles),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid, expired or revoked session.',
    }),
    ApiForbiddenResponse({ description: 'Insufficient permissions.' }),
  );
}
