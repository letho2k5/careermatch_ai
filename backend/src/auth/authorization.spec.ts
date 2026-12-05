import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  requireOwner,
  Roles,
  RolesGuard,
  type CurrentPrincipal,
} from './authorization.js';

class Resource {
  @Roles('STUDENT') student() {}
  @Roles('EMPLOYER') employer() {}
  @Roles('ADMIN') admin() {}
}

const principal = (role: CurrentPrincipal['role']): CurrentPrincipal => ({
  id: 'owner',
  email: 'test@example.invalid',
  role,
  status: 'ACTIVE',
  createdAt: new Date(0),
});
const context = (method: keyof Resource, user?: CurrentPrincipal) =>
  ({
    getHandler: () => Resource.prototype[method],
    getClass: () => Resource,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

describe('roles and ownership', () => {
  const guard = new RolesGuard(new Reflector());
  it.each([
    ['student', 'STUDENT'],
    ['employer', 'EMPLOYER'],
    ['admin', 'ADMIN'],
  ] as const)('permits %s role', (method, role) => {
    expect(guard.canActivate(context(method, principal(role)))).toBe(true);
  });
  it('distinguishes missing identity and wrong role', () => {
    expect(() => guard.canActivate(context('admin'))).toThrow(
      UnauthorizedException,
    );
    expect(() =>
      guard.canActivate(context('admin', principal('STUDENT'))),
    ).toThrow(ForbiddenException);
  });
  it('requires the database owner to match the authenticated user', () => {
    expect(() => requireOwner(principal('STUDENT'), 'owner')).not.toThrow();
    expect(() => requireOwner(principal('STUDENT'), 'other')).toThrow(
      ForbiddenException,
    );
    expect(() => requireOwner(principal('EMPLOYER'), null)).toThrow(
      ForbiddenException,
    );
  });
});
