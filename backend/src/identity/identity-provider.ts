import type { Role } from '@curiosia/contracts';

/**
 * Where accounts live (Cognito in production, a fake in tests).
 * The database keeps the people; the identity provider keeps the passwords.
 */
export interface IdentityProvider {
  /** Creates the account and adds it to the role's group. Returns the account's `sub`. */
  createUser(input: NewIdentity): Promise<{ sub: string }>;
  /** Sets a temporary password; the user must choose a new one at the next sign-in. */
  setTemporaryPassword(username: string, password: string): Promise<void>;
  /** Sets a password the user keeps (a guardian choosing their child's password). */
  setPermanentPassword(username: string, password: string): Promise<void>;
  /** Removes an account (used to undo a creation that failed halfway). */
  deleteUser(username: string): Promise<void>;
}

export interface NewIdentity {
  username: string;
  name: string;
  group: Role;
  /** Adults: verified email, used to sign in and to receive the invitation. */
  email?: string;
  /** Students created by a teacher: the temporary password the teacher hands out. Adults get one by email. */
  temporaryPassword?: string;
  /** Students created by a guardian: the password the guardian chose (no change required). */
  permanentPassword?: string;
}

export const IDENTITY_PROVIDER = Symbol('IdentityProvider');

export class UsernameTakenError extends Error {}
export class EmailTakenError extends Error {}
/** The password does not meet the user pool policy. */
export class InvalidPasswordError extends Error {}
