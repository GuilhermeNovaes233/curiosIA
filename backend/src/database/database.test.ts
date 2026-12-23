// Integration tests against a real Postgres. They need TEST_DATABASE_URL pointing to a
// disposable database (its name must contain "test"): every run wipes it.
// Locally: docker compose up -d, then TEST_DATABASE_URL from backend/.env.example.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Pool } from 'pg';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { runMigrations } from './migrate';
import * as schema from './schema';

const url = process.env.TEST_DATABASE_URL;
// Skipped locally without a database; in CI a missing database is an error, never a silent skip.
const skip = url || process.env.CI ? false : 'TEST_DATABASE_URL not set (docker compose up -d, see backend/.env.example)';

describe('database', { skip }, () => {
  let pool: Pool;
  const db = () => drizzle({ client: pool, schema });

  async function wipe() {
    await pool.query('drop schema if exists drizzle cascade; drop schema if exists public cascade; create schema public;');
  }

  async function code(promise: Promise<unknown>): Promise<string | undefined> {
    try {
      await promise;
      return undefined;
    } catch (error) {
      const e = error as { code?: string; cause?: { code?: string } };
      return e.code ?? e.cause?.code;
    }
  }

  async function createStudent(username: string) {
    const [user] = await db()
      .insert(schema.users)
      .values({ username, name: username, roles: ['student'] })
      .returning();
    await db().insert(schema.students).values({ userId: user.id, birthYear: 2016 });
    return user;
  }

  before(async () => {
    assert.ok(url, 'TEST_DATABASE_URL is required in CI');
    const name = new URL(url).pathname.slice(1);
    assert.match(name, /test/, 'TEST_DATABASE_URL must point to a database whose name contains "test"');
    pool = new Pool({ connectionString: url });
    await wipe();
    // Two tasks starting together: the advisory lock must serialize them.
    await Promise.all([runMigrations(pool), runMigrations(pool)]);
  });

  after(async () => {
    await pool?.end();
  });

  beforeEach(async () => {
    const tables = Object.values(schema)
      .filter((t): t is typeof schema.users => typeof t === 'object' && t !== null && Symbol.for('drizzle:IsDrizzleTable') in t)
      .map((t) => `"${(t as unknown as Record<symbol, string>)[Symbol.for('drizzle:Name')]}"`);
    await pool.query(`truncate ${tables.join(', ')} cascade`);
  });

  it('creates every table and is idempotent', async () => {
    await runMigrations(pool);
    const { rows } = await pool.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    assert.deepEqual(
      rows.map((r) => r.table_name),
      [
        'classroom_students',
        'classrooms',
        'consents',
        'discoveries',
        'guardianships',
        'lesson_progress',
        'school_members',
        'schools',
        'students',
        'users',
      ],
    );
  });

  it('treats usernames and emails as case-insensitive', async () => {
    await db().insert(schema.users).values({ username: 'lia.souza', name: 'Lia' });
    assert.equal(await code(db().insert(schema.users).values({ username: 'Lia.Souza', name: 'Outra' })), '23505');

    await db().insert(schema.users).values({ username: 'marina', email: 'Marina@Exemplo.com', name: 'Marina' });
    assert.equal(
      await code(db().insert(schema.users).values({ username: 'marina2', email: 'marina@exemplo.com', name: 'M' })),
      '23505',
    );
    // students have no email: many null emails are fine
    await db().insert(schema.users).values([
      { username: 'a1', name: 'A' },
      { username: 'a2', name: 'B' },
    ]);
  });

  it('defaults roles and status', async () => {
    const [user] = await db().insert(schema.users).values({ username: 'novo', name: 'Novo' }).returning();
    assert.deepEqual(user.roles, []);
    assert.equal(user.status, 'active');
    const [admin] = await db()
      .update(schema.users)
      .set({ roles: ['admin', 'teacher'] })
      .where(eq(schema.users.id, user.id))
      .returning();
    assert.deepEqual(admin.roles, ['admin', 'teacher']);
  });

  it('validates birth year and school consents', async () => {
    const [user] = await db().insert(schema.users).values({ username: 'x', name: 'X' }).returning();
    assert.equal(await code(db().insert(schema.students).values({ userId: user.id, birthYear: 1200 })), '23514');
    assert.equal(
      await code(db().insert(schema.consents).values({ kind: 'school', policyVersion: '2026-11', studentId: user.id })),
      '23514',
    );
  });

  it('deleting a student erases their data but keeps the consent record', async () => {
    const [guardian] = await db().insert(schema.users).values({ username: 'marina', name: 'Marina', roles: ['guardian'] }).returning();
    const [school] = await db().insert(schema.schools).values({ name: 'Escola', city: 'São Paulo', contactEmail: 'c@e.br' }).returning();
    const [classroom] = await db()
      .insert(schema.classrooms)
      .values({ schoolId: school.id, name: '5º A', grade: '5º ano', courseId: 'forest-guardians' })
      .returning();
    const student = await createStudent('lia.souza');
    const [consent] = await db()
      .insert(schema.consents)
      .values({ kind: 'guardian', givenBy: guardian.id, studentId: student.id, policyVersion: '2026-11' })
      .returning();
    await db().insert(schema.guardianships).values({ guardianId: guardian.id, studentId: student.id, consentId: consent.id });
    await db().insert(schema.classroomStudents).values({ classroomId: classroom.id, studentId: student.id });
    await db()
      .insert(schema.lessonProgress)
      .values({ studentId: student.id, courseId: 'forest-guardians', lessonId: 'confused-armadillo', completedAt: new Date() });
    await db()
      .insert(schema.discoveries)
      .values({ studentId: student.id, courseId: 'forest-guardians', discoveryId: 'shape-beats-color', lessonId: 'shadow-riddle' });

    await db().delete(schema.users).where(eq(schema.users.id, student.id));

    for (const table of ['students', 'guardianships', 'classroom_students', 'lesson_progress', 'discoveries']) {
      const { rows } = await pool.query(`select count(*)::int as n from ${table}`);
      assert.equal(rows[0].n, 0, `${table} should be empty`);
    }
    const [kept] = await db().select().from(schema.consents);
    assert.equal(kept.id, consent.id);
    assert.equal(kept.studentId, null);
    assert.equal(kept.givenBy, guardian.id);
  });

  it('protects schools with classrooms and keeps classrooms when a teacher leaves', async () => {
    const [teacher] = await db().insert(schema.users).values({ username: 'ricardo', name: 'Ricardo', roles: ['teacher'] }).returning();
    const [school] = await db().insert(schema.schools).values({ name: 'Escola', city: 'Campinas', contactEmail: 'c@e.br' }).returning();
    const [classroom] = await db()
      .insert(schema.classrooms)
      .values({ schoolId: school.id, teacherId: teacher.id, name: '4º B', grade: '4º ano', courseId: 'forest-guardians' })
      .returning();

    assert.equal(await code(db().delete(schema.schools).where(eq(schema.schools.id, school.id))), '23503');

    await db().delete(schema.users).where(eq(schema.users.id, teacher.id));
    const [kept] = await db().select().from(schema.classrooms).where(eq(schema.classrooms.id, classroom.id));
    assert.equal(kept.teacherId, null);
  });

  it('records progress once per lesson and discovery', async () => {
    const student = await createStudent('theo');
    const key = { studentId: student.id, courseId: 'forest-guardians', lessonId: 'misty-mystery' };
    await db().insert(schema.lessonProgress).values({ ...key, state: { step: 1 } });
    await db()
      .insert(schema.lessonProgress)
      .values({ ...key, state: { step: 2 } })
      .onConflictDoUpdate({
        target: [schema.lessonProgress.studentId, schema.lessonProgress.courseId, schema.lessonProgress.lessonId],
        set: { state: sql`excluded.state` },
      });
    const rows = await db().select().from(schema.lessonProgress);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0].state, { step: 2 });

    const discovery = { studentId: student.id, courseId: 'forest-guardians', discoveryId: 'mix-the-weather', lessonId: 'misty-mystery' };
    await db().insert(schema.discoveries).values(discovery);
    await db().insert(schema.discoveries).values(discovery).onConflictDoNothing();
    assert.equal((await db().select().from(schema.discoveries)).length, 1);
  });
});
