// End-to-end tests of the API over HTTP: the real Nest app, routes, guards,
// validation and a real Postgres (TEST_DATABASE_URL). Only two pieces are fakes:
// the token verifier (tokens are plain names here) and Cognito.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { Pool } from 'pg';
import type { Role } from '@curiosia/contracts';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { CognitoVerifier, type User } from './auth/cognito-verifier';
import { IDENTITY_PROVIDER, UsernameTakenError, type IdentityProvider, type NewIdentity } from './identity/identity-provider';
import { runMigrations } from './database/migrate';

const url = process.env.TEST_DATABASE_URL;
const skip = url || process.env.CI ? false : 'TEST_DATABASE_URL not set (docker compose up -d, see backend/.env.example)';

class FakeCognito implements IdentityProvider {
  created: NewIdentity[] = [];
  deleted: string[] = [];
  passwords: Record<string, string> = {};
  /** Usernames that "already exist" in Cognito but not in the database. */
  takenInCognito = new Set<string>();
  /** Next createUser fails with this error. */
  failNext: Error | null = null;
  /** Next createUser returns this sub (to force a database conflict). */
  subOverride: string | null = null;

  async createUser(input: NewIdentity) {
    if (this.failNext) {
      const error = this.failNext;
      this.failNext = null;
      throw error;
    }
    if (this.takenInCognito.has(input.username)) throw new UsernameTakenError(input.username);
    this.created.push(input);
    const sub = this.subOverride ?? `sub-${input.username}`;
    this.subOverride = null;
    return { sub };
  }
  async setTemporaryPassword(username: string, password: string) {
    this.passwords[username] = password;
  }
  async deleteUser(username: string) {
    this.deleted.push(username);
  }
}

describe('API', { skip }, () => {
  let app: INestApplication;
  let base: string;
  let pool: Pool;
  const cognito = new FakeCognito();
  // "token" -> signed-in user, as the real verifier would decode it
  const tokens = new Map<string, User>();
  const signIn = (token: string, sub: string, username: string, roles: Role[]) => tokens.set(token, { id: sub, username, roles });

  async function call<T = any>(token: string | null, method: string, path: string, body?: unknown) {
    const response = await fetch(`${base}/api${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : undefined) as T };
  }

  const count = async (table: string) => (await pool.query(`select count(*)::int as n from ${table}`)).rows[0].n as number;

  before(async () => {
    assert.ok(url, 'TEST_DATABASE_URL is required in CI');
    assert.match(new URL(url).pathname, /test/);
    pool = new Pool({ connectionString: url });
    await pool.query('drop schema if exists drizzle cascade; drop schema if exists public cascade; create schema public;');
    await runMigrations(pool);

    process.env.DATABASE_URL = url;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoVerifier)
      .useValue({
        configured: true,
        verify: async (token: string) => {
          const user = tokens.get(token);
          if (!user) throw new Error('invalid token');
          return user;
        },
      })
      .overrideProvider(IDENTITY_PROVIDER)
      .useValue(cognito)
      .compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });

  after(async () => {
    await app?.close();
    await pool?.end();
  });

  // The tests below run in order and build on each other, like the pilot itself:
  // admin -> school -> teacher -> classroom -> students -> lessons.
  const state: Record<string, string> = {};

  it('refuses requests without a valid token', async () => {
    assert.equal((await call(null, 'GET', '/teacher/classrooms')).status, 401);
    assert.equal((await call('nope', 'GET', '/student/me')).status, 401);
  });

  it('links the first admin on their first request', async () => {
    signIn('admin', 'sub-admin', 'guilherme', ['admin']);
    const overview = await call('admin', 'GET', '/admin/overview');
    assert.equal(overview.status, 200);
    assert.deepEqual(overview.body, { schools: 0, classrooms: 0, students: 0, activeStudentsLast7Days: 0, lessonsCompletedLast7Days: 0 });
    // a second request does not create a second row
    await call('admin', 'GET', '/admin/users');
    assert.equal((await pool.query("select count(*)::int as n from users where cognito_sub = 'sub-admin'")).rows[0].n, 1);
  });

  it('refuses a valid sign-in that has no CuriosIA account', async () => {
    signIn('stranger', 'sub-stranger', 'stranger', ['teacher']);
    const r = await call('stranger', 'GET', '/teacher/classrooms');
    assert.equal(r.status, 403);
    assert.equal(r.body.code, 'account-not-found');
  });

  it('admin creates a school and invites a teacher (Cognito emails the invitation)', async () => {
    const school = await call('admin', 'POST', '/admin/schools', {
      name: 'Colégio Horizonte',
      city: 'São Paulo',
      status: 'pilot',
      contactEmail: 'coordenacao@horizonte.edu.br',
    });
    assert.equal(school.status, 201);
    state.school = school.body.id;

    const bad = await call('admin', 'POST', '/admin/users', { name: 'X', email: 'not-an-email', role: 'teacher' });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.code, 'invalid-body');

    const noSchool = await call('admin', 'POST', '/admin/users', { name: 'Sem Escola', email: 'sem@escola.br', role: 'teacher' });
    assert.equal(noSchool.body.code, 'school-required');

    const invite = await call('admin', 'POST', '/admin/users', {
      name: 'Ricardo Alves',
      email: 'Ricardo@Horizonte.edu.br',
      role: 'teacher',
      schoolId: state.school,
    });
    assert.equal(invite.status, 201);
    assert.equal(invite.body.status, 'invited');
    assert.equal(invite.body.login, 'ricardo@horizonte.edu.br');
    const created = cognito.created.at(-1)!;
    assert.equal(created.username, 'ricardo.alves');
    assert.equal(created.group, 'teacher');
    assert.equal(created.email, 'ricardo@horizonte.edu.br');
    assert.equal(created.temporaryPassword, undefined, 'Cognito generates and emails the password');

    const again = await call('admin', 'POST', '/admin/users', {
      name: 'Outro Ricardo',
      email: 'ricardo@horizonte.edu.br',
      role: 'teacher',
      schoolId: state.school,
    });
    assert.equal(again.status, 409);
    assert.equal(again.body.code, 'email-taken');
  });

  it('teacher signs in, creates a classroom', async () => {
    signIn('teacher', 'sub-ricardo.alves', 'ricardo.alves', ['teacher']);
    const empty = await call('teacher', 'GET', '/teacher/classrooms');
    assert.equal(empty.status, 200);
    assert.deepEqual(empty.body, []);
    assert.equal((await pool.query("select status from users where username = 'ricardo.alves'")).rows[0].status, 'active');

    const unknown = await call('teacher', 'POST', '/teacher/classrooms', { name: '5º ano A', grade: '5º ano', courseId: 'nope' });
    assert.equal(unknown.body.code, 'unknown-course');

    const classroom = await call('teacher', 'POST', '/teacher/classrooms', {
      name: '5º ano A',
      grade: '5º ano',
      courseId: 'teach-the-robot',
    });
    assert.equal(classroom.status, 201);
    assert.equal(classroom.body.schoolName, 'Colégio Horizonte');
    assert.deepEqual(classroom.body.students, []);
    state.classroom = classroom.body.id;
  });

  it('teacher adds students: Cognito account without email, temporary password, school consent', async () => {
    const r = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students`, {
      name: 'Ana Beatriz Lima',
      birthYear: new Date().getFullYear() - 10,
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.username, 'ana.lima');
    assert.match(r.body.temporaryPassword, /^[a-z]+\d{4,5}$/);
    assert.ok(r.body.temporaryPassword.length >= 8);
    assert.equal(r.body.student.name, 'Ana Beatriz Lima');
    assert.deepEqual(r.body.student.progress, [{ courseId: 'teach-the-robot', completedLessons: [], discoveries: [] }]);
    state.ana = r.body.student.id;

    const identity = cognito.created.at(-1)!;
    assert.equal(identity.group, 'student');
    assert.equal(identity.email, undefined);
    assert.equal(identity.temporaryPassword, r.body.temporaryPassword);

    const consent = await pool.query('select kind, given_by, school_id, policy_version from consents where student_id = $1', [state.ana]);
    assert.equal(consent.rows[0].kind, 'school');
    assert.equal(consent.rows[0].school_id, state.school);

    // same name: next free username
    const twin = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students`, {
      name: 'Ana Lima',
      birthYear: new Date().getFullYear() - 10,
    });
    assert.equal(twin.body.username, 'ana.lima2');

    // username free in the database but taken in Cognito: skipped
    cognito.takenInCognito.add('bruno.okada');
    const bruno = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students`, {
      name: 'Bruno Okada',
      birthYear: new Date().getFullYear() - 9,
    });
    assert.equal(bruno.body.username, 'bruno.okada2');

    const tooOld = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students`, {
      name: 'Adulto',
      birthYear: 1990,
    });
    assert.equal(tooOld.status, 400);
  });

  it('undoes the Cognito account when the database write fails', async () => {
    const before = await count('users');
    cognito.subOverride = 'sub-admin'; // already used: the insert violates users_cognito_sub_unique
    const r = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students`, {
      name: 'Clara Mendes',
      birthYear: new Date().getFullYear() - 11,
    });
    assert.equal(r.status, 500);
    assert.ok(cognito.deleted.includes('clara.mendes'));
    assert.equal(await count('users'), before);
  });

  it('creates nothing when Cognito fails', async () => {
    const before = await count('users');
    cognito.failNext = new Error('throttled');
    const r = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students`, {
      name: 'Davi Ribeiro',
      birthYear: new Date().getFullYear() - 11,
    });
    assert.equal(r.status, 502);
    assert.equal(r.body.code, 'identity-provider-error');
    assert.equal(await count('users'), before);
  });

  it('student plays: progress is validated against the course manifest', async () => {
    signIn('ana', 'sub-ana.lima', 'ana.lima', ['student']);
    const me = await call('ana', 'GET', '/student/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.username, 'ana.lima');

    const post = (body: unknown) => call('ana', 'POST', '/student/progress', body);
    const lesson = { courseId: 'teach-the-robot', lessonId: 'bipo-knows-nothing' };
    assert.equal((await post({ type: 'discovery', ...lesson, discovery: 'learns-from-examples' })).status, 204);
    assert.equal((await post({ type: 'discovery', ...lesson, discovery: 'learns-from-examples' })).status, 204, 'repeat is harmless');
    assert.equal((await post({ type: 'discovery', ...lesson, discovery: 'bias' })).body.code, 'unknown-discovery');
    assert.equal((await post({ type: 'completed', courseId: 'teach-the-robot', lessonId: 'nope' })).body.code, 'unknown-lesson');
    assert.equal((await post({ type: 'hack', ...lesson })).status, 400);
    assert.equal((await post({ type: 'save', ...lesson, state: { step: 3 } })).status, 204);
    assert.equal((await post({ type: 'save', ...lesson, state: 'x'.repeat(40_000) })).status, 413);
    assert.equal((await post({ type: 'completed', ...lesson })).status, 204);

    const after = await call('ana', 'GET', '/student/me');
    const progress = after.body.progress[0];
    assert.deepEqual(progress.completedLessons, ['bipo-knows-nothing']);
    assert.deepEqual(progress.discoveries, ['learns-from-examples']);
    assert.ok(progress.lastActivityAt);
  });

  it('teacher sees the student progress; overview counts it', async () => {
    const classroom = await call('teacher', 'GET', `/teacher/classrooms/${state.classroom}`);
    assert.equal(classroom.status, 200);
    assert.deepEqual(
      classroom.body.students.map((s: { username: string }) => s.username),
      ['ana.lima', 'ana.lima2', 'bruno.okada2'], // sorted by name: Ana Beatriz Lima, Ana Lima, Bruno Okada
    );
    const ana = classroom.body.students.find((s: { id: string }) => s.id === state.ana);
    assert.deepEqual(ana.progress[0].completedLessons, ['bipo-knows-nothing']);

    const overview = await call('admin', 'GET', '/admin/overview');
    assert.deepEqual(overview.body, { schools: 1, classrooms: 1, students: 3, activeStudentsLast7Days: 1, lessonsCompletedLast7Days: 1 });
    const schools = await call('admin', 'GET', '/admin/schools');
    assert.equal(schools.body[0].classrooms, 1);
    assert.equal(schools.body[0].students, 3);
  });

  it('teacher resets a forgotten password', async () => {
    const r = await call('teacher', 'POST', `/teacher/classrooms/${state.classroom}/students/${state.ana}/password`);
    assert.equal(r.status, 200);
    assert.equal(r.body.username, 'ana.lima');
    assert.equal(cognito.passwords['ana.lima'], r.body.temporaryPassword);
  });

  it('keeps each role in its own area', async () => {
    assert.equal((await call('ana', 'GET', '/teacher/classrooms')).status, 403);
    assert.equal((await call('ana', 'GET', '/admin/users')).status, 403);
    assert.equal((await call('teacher', 'GET', '/student/me')).status, 403);
    assert.equal((await call('teacher', 'POST', '/admin/schools', {})).status, 403);
  });

  it("another teacher cannot see or change this classroom", async () => {
    const other = await call('admin', 'POST', '/admin/users', {
      name: 'Patrícia Gomes',
      email: 'patricia@outra.edu.br',
      role: 'teacher',
      schoolId: state.school,
    });
    assert.equal(other.status, 201);
    signIn('patricia', 'sub-patricia.gomes', 'patricia.gomes', ['teacher']);
    assert.equal((await call('patricia', 'GET', `/teacher/classrooms/${state.classroom}`)).status, 404);
    assert.equal(
      (await call('patricia', 'POST', `/teacher/classrooms/${state.classroom}/students`, { name: 'Intruso', birthYear: new Date().getFullYear() - 10 })).status,
      404,
    );
    assert.equal((await call('patricia', 'POST', `/teacher/classrooms/${state.classroom}/students/${state.ana}/password`)).status, 404);
    assert.deepEqual((await call('patricia', 'GET', '/teacher/classrooms')).body, []);
    assert.equal((await call('patricia', 'GET', '/teacher/classrooms/not-a-uuid')).status, 400);
  });
});
