"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const auth_guard_1 = require("./auth.guard");
function fakeVerifier(options = {}) {
    return {
        configured: options.configured ?? true,
        async verify(token) {
            if (token !== 'valid' || !options.user)
                throw new Error('invalid token');
            return options.user;
        },
    };
}
function context(authorization, requiredRoles) {
    const req = { headers: { authorization } };
    const handler = () => undefined;
    if (requiredRoles)
        Reflect.defineMetadata('roles', requiredRoles, handler);
    return {
        req,
        ctx: {
            switchToHttp: () => ({ getRequest: () => req }),
            getHandler: () => handler,
            getClass: () => class {
            },
        },
    };
}
const guardian = { id: 'u1', username: 'ana', roles: ['guardian'] };
const student = { id: 'u2', username: 'bipo123', roles: ['student'] };
(0, node_test_1.test)('without Cognito configured, rejects everything (fails closed)', async () => {
    const g = new auth_guard_1.AuthGuard(fakeVerifier({ configured: false }), new core_1.Reflector());
    await strict_1.default.rejects(g.canActivate(context('Bearer valid').ctx), common_1.ServiceUnavailableException);
});
(0, node_test_1.test)('no token: 401', async () => {
    const g = new auth_guard_1.AuthGuard(fakeVerifier({ user: guardian }), new core_1.Reflector());
    await strict_1.default.rejects(g.canActivate(context(undefined).ctx), common_1.UnauthorizedException);
});
(0, node_test_1.test)('invalid token: 401', async () => {
    const g = new auth_guard_1.AuthGuard(fakeVerifier({ user: guardian }), new core_1.Reflector());
    await strict_1.default.rejects(g.canActivate(context('Bearer fake').ctx), common_1.UnauthorizedException);
});
(0, node_test_1.test)('valid token with no role requirement: allowed and user attached', async () => {
    const g = new auth_guard_1.AuthGuard(fakeVerifier({ user: student }), new core_1.Reflector());
    const { req, ctx } = context('Bearer valid');
    strict_1.default.equal(await g.canActivate(ctx), true);
    strict_1.default.deepEqual(req.user, student);
});
(0, node_test_1.test)('student on an adults-only route: 403', async () => {
    const g = new auth_guard_1.AuthGuard(fakeVerifier({ user: student }), new core_1.Reflector());
    await strict_1.default.rejects(g.canActivate(context('Bearer valid', ['guardian', 'teacher', 'admin']).ctx), common_1.ForbiddenException);
});
(0, node_test_1.test)('guardian on an adults route: allowed', async () => {
    const g = new auth_guard_1.AuthGuard(fakeVerifier({ user: guardian }), new core_1.Reflector());
    strict_1.default.equal(await g.canActivate(context('Bearer valid', ['guardian', 'teacher']).ctx), true);
});
//# sourceMappingURL=auth.guard.test.js.map