import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ForbiddenException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import type { CognitoVerifier, User } from './cognito-verifier';

function fakeVerifier(options: { configured?: boolean; user?: User } = {}) {
  return {
    configured: options.configured ?? true,
    async verify(token: string) {
      if (token !== 'valid' || !options.user) throw new Error('invalid token');
      return options.user;
    },
  } as unknown as CognitoVerifier;
}

function context(authorization: string | undefined, requiredRoles?: string[]) {
  const req: Record<string, unknown> = { headers: { authorization } };
  const handler = () => undefined;
  if (requiredRoles) Reflect.defineMetadata('roles', requiredRoles, handler);
  return {
    req,
    ctx: {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => handler,
      getClass: () => class {},
    } as never,
  };
}

const guardian: User = { id: 'u1', username: 'ana', roles: ['guardian'] };
const student: User = { id: 'u2', username: 'bipo123', roles: ['student'] };

test('without Cognito configured, rejects everything (fails closed)', async () => {
  const g = new AuthGuard(fakeVerifier({ configured: false }), new Reflector());
  await assert.rejects(g.canActivate(context('Bearer valid').ctx), ServiceUnavailableException);
});

test('no token: 401', async () => {
  const g = new AuthGuard(fakeVerifier({ user: guardian }), new Reflector());
  await assert.rejects(g.canActivate(context(undefined).ctx), UnauthorizedException);
});

test('invalid token: 401', async () => {
  const g = new AuthGuard(fakeVerifier({ user: guardian }), new Reflector());
  await assert.rejects(g.canActivate(context('Bearer fake').ctx), UnauthorizedException);
});

test('valid token with no role requirement: allowed and user attached', async () => {
  const g = new AuthGuard(fakeVerifier({ user: student }), new Reflector());
  const { req, ctx } = context('Bearer valid');
  assert.equal(await g.canActivate(ctx), true);
  assert.deepEqual(req.user, student);
});

test('student on an adults-only route: 403', async () => {
  const g = new AuthGuard(fakeVerifier({ user: student }), new Reflector());
  await assert.rejects(
    g.canActivate(context('Bearer valid', ['guardian', 'teacher', 'admin']).ctx),
    ForbiddenException,
  );
});

test('guardian on an adults route: allowed', async () => {
  const g = new AuthGuard(fakeVerifier({ user: guardian }), new Reflector());
  assert.equal(await g.canActivate(context('Bearer valid', ['guardian', 'teacher']).ctx), true);
});
