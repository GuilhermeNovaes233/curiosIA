import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';
import { MAX_CHILDREN_PER_GUARDIAN, type NewChild, type Student } from '@curiosia/contracts';
import { Database } from '../database/database';
import { consents, guardianships, students, users } from '../database/schema';
import { CourseCatalog } from '../courses/catalog';
import { AccountFactory } from '../accounts/account-factory';
import type { Account } from '../accounts/accounts';
import { loadStudents } from '../students/student-views';
import { apiError } from '../common/errors';
import { POLICY_VERSION } from '../common/legal';
import { IDENTITY_PROVIDER, InvalidPasswordError, type IdentityProvider } from '../identity/identity-provider';

@Injectable()
export class GuardianService {
  constructor(
    private readonly database: Database,
    private readonly catalog: CourseCatalog,
    private readonly accounts: AccountFactory,
    @Inject(IDENTITY_PROVIDER) private readonly identity: IdentityProvider,
  ) {}

  private get db() {
    return this.database.db;
  }

  async listChildren(guardian: Account): Promise<Student[]> {
    const rows = await this.db
      .select({ id: guardianships.studentId })
      .from(guardianships)
      .where(eq(guardianships.guardianId, guardian.id))
      .orderBy(asc(guardianships.createdAt));
    return loadStudents(
      this.db,
      this.catalog,
      rows.map((r) => r.id),
    );
  }

  async getChild(guardian: Account, childId: string): Promise<Student> {
    await this.assertGuardianOf(guardian, childId);
    const [child] = await loadStudents(this.db, this.catalog, [childId]);
    if (!child) throw apiError(HttpStatus.NOT_FOUND, 'child-not-found');
    return child;
  }

  /**
   * The guardian creates the child's account: they choose the username and the
   * password, and give the consent (LGPD art. 14, §1), recorded with the policy version.
   */
  async createChild(guardian: Account, input: NewChild): Promise<Student> {
    const [{ n }] = await this.db.select({ n: count() }).from(guardianships).where(eq(guardianships.guardianId, guardian.id));
    if (n >= MAX_CHILDREN_PER_GUARDIAN) {
      throw apiError(HttpStatus.CONFLICT, 'children-limit', `A family account has up to ${MAX_CHILDREN_PER_GUARDIAN} children`);
    }

    const { result: childId } = await this.accounts.create(
      { name: input.name, group: 'student', username: input.username, permanentPassword: input.password },
      async (tx, { sub, username }) => {
        const [user] = await tx
          .insert(users)
          .values({ cognitoSub: sub, username, name: input.name, roles: ['student'] })
          .returning({ id: users.id });
        await tx.insert(students).values({ userId: user.id, birthYear: input.birthYear });
        const [consent] = await tx
          .insert(consents)
          .values({ studentId: user.id, kind: 'guardian', givenBy: guardian.id, policyVersion: POLICY_VERSION })
          .returning({ id: consents.id });
        await tx.insert(guardianships).values({ guardianId: guardian.id, studentId: user.id, consentId: consent.id });
        return user.id;
      },
    );
    return this.getChild(guardian, childId);
  }

  /** The child forgot the password: the guardian sets a new one. */
  async setChildPassword(guardian: Account, childId: string, password: string): Promise<void> {
    await this.assertGuardianOf(guardian, childId);
    const [user] = await this.db.select({ username: users.username }).from(users).where(eq(users.id, childId));
    try {
      await this.identity.setPermanentPassword(user.username, password);
    } catch (error) {
      if (error instanceof InvalidPasswordError) throw apiError(HttpStatus.BAD_REQUEST, 'invalid-password');
      throw error;
    }
  }

  /** Someone else's child looks exactly like a child that does not exist. */
  private async assertGuardianOf(guardian: Account, childId: string) {
    const [link] = await this.db
      .select({ id: guardianships.studentId })
      .from(guardianships)
      .where(and(eq(guardianships.guardianId, guardian.id), eq(guardianships.studentId, childId)));
    if (!link) throw apiError(HttpStatus.NOT_FOUND, 'child-not-found');
  }
}
