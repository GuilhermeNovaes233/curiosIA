"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const roles_decorator_1 = require("./roles.decorator");
const cognito_verifier_1 = require("./cognito-verifier");
/** Requires a valid token and, when the route asks for it, one of the roles. Fails closed. */
let AuthGuard = class AuthGuard {
    verifier;
    reflector;
    constructor(verifier, reflector) {
        this.verifier = verifier;
        this.reflector = reflector;
    }
    async canActivate(ctx) {
        const req = ctx.switchToHttp().getRequest();
        if (!this.verifier.configured)
            throw new common_1.ServiceUnavailableException('Authentication unavailable');
        const [scheme, token] = (req.headers.authorization ?? '').split(' ');
        if (scheme !== 'Bearer' || !token)
            throw new common_1.UnauthorizedException();
        try {
            req.user = await this.verifier.verify(token);
        }
        catch {
            throw new common_1.UnauthorizedException();
        }
        const required = this.reflector.getAllAndOverride(roles_decorator_1.ROLES_KEY, [
            ctx.getHandler(),
            ctx.getClass(),
        ]);
        if (required?.length && !required.some((r) => req.user.roles.includes(r))) {
            throw new common_1.ForbiddenException();
        }
        return true;
    }
};
exports.AuthGuard = AuthGuard;
exports.AuthGuard = AuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [cognito_verifier_1.CognitoVerifier,
        core_1.Reflector])
], AuthGuard);
//# sourceMappingURL=auth.guard.js.map