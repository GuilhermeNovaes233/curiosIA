import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { User } from '../auth/cognito-verifier';
import { Database } from '../database/database';
import { users } from '../database/schema';
import { apiError, pgCode } from '../common/errors';

export type Account = typeof users.$inferSelect;

/**
 * Maps the signed-in Cognito user (token `sub`) to their row in `users`.
 * Accounts are created by the API (invites, students), so a token without a row
 * is refused, with one exception: the first admin, created by hand in the
 * Cognito console, gets a row on the first request.
 */
@Injectable()
export class Accounts {
  private readonly logger = new Logger(Accounts.name);

  constructor(private readonly database: Database) {}

  async current(user: User): Promise<Account> {
    const db = this.database.db;
    let [account] = await db.select().from(users).where(eq(users.cognitoSub, user.id));

    if (!account && user.roles.includes('admin')) {
      try {
        [account] = await db
          .insert(users)
          .values({ cognitoSub: user.id, username: user.username, name: user.username, roles: user.roles })
          .returning();
        this.logger.log(`Admin account linked on first sign-in: ${user.username}`);
      } catch (error) {
        // two first requests at once: the other one created the row
        if (pgCode(error) !== '23505') throw error;
        [account] = await db.select().from(users).where(eq(users.cognitoSub, user.id));
      }
    }
    if (!account) throw apiError(HttpStatus.FORBIDDEN, 'account-not-found', 'No CuriosIA account for this sign-in');
    if (account.status === 'disabled') throw apiError(HttpStatus.FORBIDDEN, 'account-disabled');

    if (account.status === 'invited') {
      // first sign-in after the invitation
      [account] = await db.update(users).set({ status: 'active' }).where(eq(users.id, account.id)).returning();
    }
    return account;
  }
}
