/**
 * CuriosIA database schema (PostgreSQL, Drizzle ORM).
 *
 * After changing this file, generate the migration and commit it:
 *   pnpm --filter @curiosia/backend db:generate
 *
 * Principles:
 * - Accounts live in Cognito; `users` mirrors them (cognito_sub) with what the
 *   portals need to list and search people.
 * - Students are users too (they sign in), with their extra data in `students`.
 * - Courses are content packages (courses/<id>/course.json), so course, lesson
 *   and discovery ids are plain text, checked by the API against the manifests.
 * - Children's data is kept to the minimum (LGPD art. 14): name, birth year,
 *   username and progress. No email, phone, photo or location for students.
 */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { AVATAR_COLORS, ROLES } from '@curiosia/contracts';

/* Enums */

export const roleEnum = pgEnum('role', ROLES);
export const userStatusEnum = pgEnum('user_status', ['active', 'invited', 'disabled']);
export const schoolStatusEnum = pgEnum('school_status', ['pilot', 'active', 'paused']);
export const avatarColorEnum = pgEnum('avatar_color', AVATAR_COLORS);
/** Who gave consent for a student's data: their guardian, or the school (which holds the families' authorization). */
export const consentKindEnum = pgEnum('consent_kind', ['guardian', 'school']);

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* People */

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Cognito `sub`. Null only between creating the row and creating the Cognito account. */
    cognitoSub: text('cognito_sub').unique(),
    /** Cognito username: what students type to sign in. Unique regardless of case. */
    username: text('username').notNull(),
    /** Adults only. */
    email: text('email'),
    name: text('name').notNull(),
    /** Mirrors the Cognito groups, so the admin can list people by role. */
    roles: roleEnum('roles').array().notNull().default(sql`'{}'`),
    status: userStatusEnum('status').notNull().default('active'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('users_username_key').on(sql`lower(${t.username})`),
    uniqueIndex('users_email_key')
      .on(sql`lower(${t.email})`)
      .where(sql`${t.email} is not null`),
    index('users_roles_idx').using('gin', t.roles),
  ],
);

export const students = pgTable(
  'students',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    birthYear: smallint('birth_year').notNull(),
    avatar: avatarColorEnum('avatar').notNull().default('purple'),
  },
  (t) => [check('students_birth_year_check', sql`${t.birthYear} between 1990 and 2100`)],
);

/* Schools and classrooms */

export const schools = pgTable('schools', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  status: schoolStatusEnum('status').notNull().default('pilot'),
  contactEmail: text('contact_email').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Teachers (and school coordinators) linked to a school. */
export const schoolMembers = pgTable(
  'school_members',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => schools.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.userId] }), index('school_members_user_idx').on(t.userId)],
);

export const classrooms = pgTable(
  'classrooms',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** A school with classrooms cannot be deleted by accident. */
    schoolId: uuid('school_id')
      .notNull()
      .references(() => schools.id, { onDelete: 'restrict' }),
    /** The classroom (and its students' history) survives the teacher's account. */
    teacherId: uuid('teacher_id').references(() => users.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    grade: text('grade').notNull(),
    courseId: text('course_id').notNull(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('classrooms_teacher_idx').on(t.teacherId), index('classrooms_school_idx').on(t.schoolId)],
);

export const classroomStudents = pgTable(
  'classroom_students',
  {
    classroomId: uuid('classroom_id')
      .notNull()
      .references(() => classrooms.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.userId, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.classroomId, t.studentId] }), index('classroom_students_student_idx').on(t.studentId)],
);

/* Families and consent (LGPD) */

/**
 * Record of the consent that allowed a student account to exist.
 * Kept when the student is deleted (student_id becomes null), as proof that
 * the data was processed with authorization.
 */
export const consents = pgTable(
  'consents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id').references(() => users.id, { onDelete: 'set null' }),
    kind: consentKindEnum('kind').notNull(),
    /** The guardian who consented, or the teacher who created the account on the school's behalf. */
    givenBy: uuid('given_by').references(() => users.id, { onDelete: 'set null' }),
    schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'set null' }),
    /** Version of the privacy policy shown when consenting, e.g. "2026-11". */
    policyVersion: text('policy_version').notNull(),
    givenAt: timestamp('given_at', { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('consents_student_idx').on(t.studentId),
    check('consents_school_kind_check', sql`${t.kind} <> 'school' or ${t.schoolId} is not null`),
  ],
);

export const guardianships = pgTable(
  'guardianships',
  {
    guardianId: uuid('guardian_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.userId, { onDelete: 'cascade' }),
    consentId: uuid('consent_id')
      .notNull()
      .references(() => consents.id, { onDelete: 'restrict' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.guardianId, t.studentId] }), index('guardianships_student_idx').on(t.studentId)],
);

/* Progress */

/** One row per lesson a student has opened. */
export const lessonProgress = pgTable(
  'lesson_progress',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.userId, { onDelete: 'cascade' }),
    courseId: text('course_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    /** Opaque state saved by the lesson (LessonMessage "save"); the API caps its size. */
    state: jsonb('state'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.courseId, t.lessonId] }),
    // "active in the last 7 days" in the admin and teacher views
    index('lesson_progress_updated_idx').on(t.updatedAt),
  ],
);

/** Discoveries found by a student; each discovery id is unique within its course. */
export const discoveries = pgTable(
  'discoveries',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.userId, { onDelete: 'cascade' }),
    courseId: text('course_id').notNull(),
    discoveryId: text('discovery_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    foundAt: timestamp('found_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.courseId, t.discoveryId] })],
);
