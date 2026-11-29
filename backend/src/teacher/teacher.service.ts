import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import type {
  Classroom,
  CreatedStudentLogin,
  NewClassroom,
  NewClassroomStudent,
  StudentPasswordReset,
} from '@curiosia/contracts';
import { Database } from '../database/database';
import { classrooms, classroomStudents, consents, schoolMembers, schools, students, users } from '../database/schema';
import { CourseCatalog } from '../courses/catalog';
import { AccountFactory } from '../accounts/account-factory';
import type { Account } from '../accounts/accounts';
import { loadStudents } from '../students/student-views';
import { apiError } from '../common/errors';
import { POLICY_VERSION } from '../common/legal';
import { temporaryPassword } from '../identity/credentials';
import { IDENTITY_PROVIDER, type IdentityProvider } from '../identity/identity-provider';

@Injectable()
export class TeacherService {
  constructor(
    private readonly database: Database,
    private readonly catalog: CourseCatalog,
    private readonly accounts: AccountFactory,
    @Inject(IDENTITY_PROVIDER) private readonly identity: IdentityProvider,
  ) {}

  private get db() {
    return this.database.db;
  }

  async listClassrooms(teacher: Account): Promise<Classroom[]> {
    const rows = await this.db
      .select({ classroom: classrooms, schoolName: schools.name })
      .from(classrooms)
      .innerJoin(schools, eq(schools.id, classrooms.schoolId))
      .where(and(eq(classrooms.teacherId, teacher.id), isNull(classrooms.archivedAt)))
      .orderBy(classrooms.name);
    return this.withStudents(rows);
  }

  async getClassroom(teacher: Account, id: string): Promise<Classroom> {
    const rows = await this.db
      .select({ classroom: classrooms, schoolName: schools.name })
      .from(classrooms)
      .innerJoin(schools, eq(schools.id, classrooms.schoolId))
      .where(and(eq(classrooms.id, id), eq(classrooms.teacherId, teacher.id), isNull(classrooms.archivedAt)));
    // another teacher's classroom looks exactly like one that does not exist
    if (rows.length === 0) throw apiError(HttpStatus.NOT_FOUND, 'classroom-not-found');
    return (await this.withStudents(rows))[0];
  }

  async createClassroom(teacher: Account, input: NewClassroom): Promise<Classroom> {
    if (!this.catalog.get(input.courseId)) throw apiError(HttpStatus.BAD_REQUEST, 'unknown-course');

    const memberships = await this.db
      .select({ id: schools.id })
      .from(schoolMembers)
      .innerJoin(schools, eq(schools.id, schoolMembers.schoolId))
      .where(eq(schoolMembers.userId, teacher.id));
    if (memberships.length === 0) throw apiError(HttpStatus.CONFLICT, 'no-school', 'The teacher is not linked to a school');

    let schoolId = input.schoolId;
    if (schoolId) {
      if (!memberships.some((m) => m.id === schoolId)) throw apiError(HttpStatus.FORBIDDEN, 'not-a-member-of-school');
    } else if (memberships.length === 1) {
      schoolId = memberships[0].id;
    } else {
      throw apiError(HttpStatus.BAD_REQUEST, 'school-required', 'The teacher belongs to several schools: choose one');
    }

    const [created] = await this.db
      .insert(classrooms)
      .values({ schoolId, teacherId: teacher.id, name: input.name, grade: input.grade, courseId: input.courseId })
      .returning();
    return this.getClassroom(teacher, created.id);
  }

  async addStudent(teacher: Account, classroomId: string, input: NewClassroomStudent): Promise<CreatedStudentLogin> {
    const classroom = await this.getClassroom(teacher, classroomId);
    const password = temporaryPassword();

    const { result: studentId, username } = await this.accounts.create(
      { name: input.name, group: 'student', temporaryPassword: password },
      async (tx, { sub, username }) => {
        const [user] = await tx
          .insert(users)
          .values({ cognitoSub: sub, username, name: input.name, roles: ['student'] })
          .returning({ id: users.id });
        await tx.insert(students).values({ userId: user.id, birthYear: input.birthYear });
        await tx.insert(classroomStudents).values({ classroomId: classroom.id, studentId: user.id });
        // The school holds the families' authorization; the teacher acts on its behalf.
        await tx.insert(consents).values({
          studentId: user.id,
          kind: 'school',
          givenBy: teacher.id,
          schoolId: classroom.schoolId,
          policyVersion: POLICY_VERSION,
        });
        return user.id;
      },
    );

    const [student] = await loadStudents(this.db, this.catalog, [studentId]);
    return { student, username, temporaryPassword: password };
  }

  /** A student forgot the password: the teacher hands out a new temporary one. */
  async resetStudentPassword(teacher: Account, classroomId: string, studentId: string): Promise<StudentPasswordReset> {
    await this.getClassroom(teacher, classroomId);
    const [row] = await this.db
      .select({ username: users.username })
      .from(classroomStudents)
      .innerJoin(users, eq(users.id, classroomStudents.studentId))
      .where(and(eq(classroomStudents.classroomId, classroomId), eq(classroomStudents.studentId, studentId)));
    if (!row) throw apiError(HttpStatus.NOT_FOUND, 'student-not-found');

    const password = temporaryPassword();
    await this.identity.setTemporaryPassword(row.username, password);
    return { username: row.username, temporaryPassword: password };
  }

  private async withStudents(
    rows: { classroom: typeof classrooms.$inferSelect; schoolName: string }[],
  ): Promise<Classroom[]> {
    if (rows.length === 0) return [];
    const members = await this.db
      .select()
      .from(classroomStudents)
      .where(
        inArray(
          classroomStudents.classroomId,
          rows.map((r) => r.classroom.id),
        ),
      )
      .orderBy(desc(classroomStudents.joinedAt));
    const all = await loadStudents(
      this.db,
      this.catalog,
      [...new Set(members.map((m) => m.studentId))],
    );
    const byId = new Map(all.map((s) => [s.id, s]));
    return rows.map(({ classroom, schoolName }) => ({
      id: classroom.id,
      name: classroom.name,
      schoolId: classroom.schoolId,
      schoolName,
      grade: classroom.grade,
      courseId: classroom.courseId,
      students: members
        .filter((m) => m.classroomId === classroom.id)
        .map((m) => byId.get(m.studentId))
        .filter((s) => s !== undefined)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }));
  }
}
