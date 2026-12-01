import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { Role } from '@curiosia/contracts';
import { Database, type Db } from '../database/database';
import { users } from '../database/schema';
import { apiError, pgCode } from '../common/errors';
import { usernameCandidates } from '../identity/credentials';
import {
  EmailTakenError,
  IDENTITY_PROVIDER,
  InvalidPasswordError,
  UsernameTakenError,
  type IdentityProvider,
} from '../identity/identity-provider';

export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

export interface NewAccount {
  name: string;
  group: Role;
  email?: string;
  temporaryPassword?: string;
  permanentPassword?: string;
  /** Use exactly this username (chosen by a guardian) instead of deriving one from the name. */
  username?: string;
}

const MAX_ATTEMPTS = 50;

/**
 * Creates an account in two systems that cannot share a transaction:
 * 1. picks a free username (database and Cognito);
 * 2. creates the Cognito account;
 * 3. writes the rows in one database transaction (`persist`);
 * if step 3 fails, the Cognito account is deleted, so no half-created account remains.
 */
@Injectable()
export class AccountFactory {
  private readonly logger = new Logger(AccountFactory.name);

  constructor(
    private readonly database: Database,
    @Inject(IDENTITY_PROVIDER) private readonly identity: IdentityProvider,
  ) {}

  async create<T>(input: NewAccount, persist: (tx: Tx, created: { sub: string; username: string }) => Promise<T>) {
    const db = this.database.db;
    let attempts = 0;
    const exact = input.username?.toLowerCase();
    const usernameTaken = () => apiError(HttpStatus.CONFLICT, 'username-taken', 'This username is already in use');
    const candidates = exact ? [exact] : usernameCandidates(input.name);
    for (const username of candidates) {
      if (++attempts > MAX_ATTEMPTS) break;
      const [taken] = await db
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.username}) = ${username}`);
      if (taken) {
        if (exact) throw usernameTaken();
        continue;
      }

      let sub: string;
      try {
        const { username: _chosen, ...identity } = input;
        ({ sub } = await this.identity.createUser({ ...identity, username }));
      } catch (error) {
        if (error instanceof UsernameTakenError) {
          if (exact) throw usernameTaken();
          continue;
        }
        if (error instanceof EmailTakenError) throw apiError(HttpStatus.CONFLICT, 'email-taken', 'This email already has an account');
        if (error instanceof InvalidPasswordError) throw apiError(HttpStatus.BAD_REQUEST, 'invalid-password', 'The password does not meet the policy');
        if (error instanceof HttpException) throw error;
        this.logger.error(`Identity provider failed for ${username}: ${(error as Error).message}`);
        throw apiError(HttpStatus.BAD_GATEWAY, 'identity-provider-error', 'Could not create the account');
      }

      try {
        const result = await db.transaction((tx) => persist(tx, { sub, username }));
        return { result, username };
      } catch (error) {
        await this.identity
          .deleteUser(username)
          .catch((e: Error) => this.logger.error(`Could not undo account ${username}: ${e.message}`));
        // someone took the same username between the check and the insert: try the next one
        if (pgCode(error) === '23505' && String((error as { cause?: { constraint?: string } }).cause?.constraint ?? '').includes('username')) {
          if (exact) throw usernameTaken();
          continue;
        }
        throw error;
      }
    }
    throw apiError(HttpStatus.CONFLICT, 'username-unavailable', 'No free username for this name');
  }
}
