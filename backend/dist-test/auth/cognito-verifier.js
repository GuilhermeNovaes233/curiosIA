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
var CognitoVerifier_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CognitoVerifier = void 0;
const common_1 = require("@nestjs/common");
const aws_jwt_verify_1 = require("aws-jwt-verify");
const contracts_1 = require("@curiosia/contracts");
/** Validates access tokens issued by Cognito (signature, issuer, client and expiry). */
let CognitoVerifier = CognitoVerifier_1 = class CognitoVerifier {
    logger = new common_1.Logger(CognitoVerifier_1.name);
    verifier;
    constructor() {
        const userPoolId = process.env.COGNITO_USER_POOL_ID;
        const clientId = process.env.COGNITO_CLIENT_ID;
        if (!userPoolId || !clientId) {
            this.logger.warn('COGNITO_USER_POOL_ID/COGNITO_CLIENT_ID missing: protected routes will reject every request');
            this.verifier = null;
            return;
        }
        this.verifier = aws_jwt_verify_1.CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'access' });
    }
    get configured() {
        return this.verifier !== null;
    }
    async verify(token) {
        if (!this.verifier)
            throw new Error('Cognito is not configured');
        const payload = await this.verifier.verify(token);
        const groups = payload['cognito:groups'] ?? [];
        return {
            id: payload.sub,
            username: String(payload.username ?? ''),
            roles: groups.filter((g) => contracts_1.ROLES.includes(g)),
        };
    }
};
exports.CognitoVerifier = CognitoVerifier;
exports.CognitoVerifier = CognitoVerifier = CognitoVerifier_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], CognitoVerifier);
//# sourceMappingURL=cognito-verifier.js.map