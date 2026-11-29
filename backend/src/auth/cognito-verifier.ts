import { Injectable, Logger } from '@nestjs/common';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { ROLES, type Role } from '@curiosia/contracts';

export interface User {
  id: string;
  username: string;
  roles: Role[];
}

/** Validates access tokens issued by Cognito (signature, issuer, client and expiry). */
@Injectable()
export class CognitoVerifier {
  private readonly logger = new Logger(CognitoVerifier.name);
  private readonly verifier;

  constructor() {
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
    const clientId = process.env.COGNITO_CLIENT_ID;
    if (!userPoolId || !clientId) {
      this.logger.warn('COGNITO_USER_POOL_ID/COGNITO_CLIENT_ID missing: protected routes will reject every request');
      this.verifier = null;
      return;
    }
    this.verifier = CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'access' });
  }

  get configured() {
    return this.verifier !== null;
  }

  async verify(token: string): Promise<User> {
    if (!this.verifier) throw new Error('Cognito is not configured');
    const payload = await this.verifier.verify(token);
    const groups = (payload['cognito:groups'] as string[] | undefined) ?? [];
    return {
      id: payload.sub,
      username: String(payload.username ?? ''),
      roles: groups.filter((g): g is Role => (ROLES as readonly string[]).includes(g)),
    };
  }
}
