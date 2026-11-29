import { HttpStatus, Injectable } from '@nestjs/common';
import { countDistinct, count, desc, eq, gt, isNull, isNotNull, and, sql } from 'drizzle-orm';
import type { AdminOverview, AdminUser, NewAdult, NewSchool, School } from '@curiosia/contracts';
import { Database } from '../database/database';
import { classrooms, classroomStudents, discoveries, lessonProgress, schoolMembers, schools, students, users } from '../database/schema';
import { AccountFactory } from '../accounts/account-factory';
import { apiError } from '../common/errors';

const WEEK = sql`now() - interval '7 days'`;

@Injectable()
export class AdminService {
  constructor(
    private readonly database: Database,
    private readonly accounts: AccountFactory,
  ) {}

  private get db() {
    return this.database.db;
  }

  async overview(): Promise<AdminOverview> {
    const db = this.db;
    const [[s], [c], [st], [active], [completed]] = await Promise.all([
      db.select({ n: count() }).from(schools),
      db.select({ n: count() }).from(classrooms).where(isNull(classrooms.archivedAt)),
      db.select({ n: count() }).from(students),
      db.execute<{ n: number }>(sql`
        select count(distinct student_id)::int as n from (
          select ${lessonProgress.studentId} as student_id from ${lessonProgress} where ${lessonProgress.updatedAt} > ${WEEK}
          union
          select ${discoveries.studentId} from ${discoveries} where ${discoveries.foundAt} > ${WEEK}
        ) recent`).then((r) => r.rows),
      db
        .select({ n: count() })
        .from(lessonProgress)
        .where(and(isNotNull(lessonProgress.completedAt), gt(lessonProgress.completedAt, WEEK))),
    ]);
    return {
      schools: s.n,
      classrooms: c.n,
      students: st.n,
      activeStudentsLast7Days: Number(active.n),
      lessonsCompletedLast7Days: completed.n,
    };
  }

  async listSchools(): Promise<School[]> {
    const rows = await this.db
      .select({
        school: schools,
        classrooms: countDistinct(classrooms.id),
        students: countDistinct(classroomStudents.studentId),
      })
      .from(schools)
      .leftJoin(classrooms, and(eq(classrooms.schoolId, schools.id), isNull(classrooms.archivedAt)))
      .leftJoin(classroomStudents, eq(classroomStudents.classroomId, classrooms.id))
      .groupBy(schools.id)
      .orderBy(schools.name);
    return rows.map((r) => this.toSchool(r.school, r.classrooms, r.students));
  }

  async createSchool(input: NewSchool): Promise<School> {
    const [school] = await this.db.insert(schools).values(input).returning();
    return this.toSchool(school, 0, 0);
  }

  async listUsers(): Promise<AdminUser[]> {
    const rows = await this.db.select().from(users).orderBy(desc(users.createdAt)).limit(1000);
    return rows.map((u) => this.toUser(u));
  }

  /** Creates an adult's account; Cognito emails them a temporary password. */
  async inviteAdult(input: NewAdult): Promise<AdminUser> {
    if (input.role === 'teacher' && !input.schoolId) throw apiError(HttpStatus.BAD_REQUEST, 'school-required');
    if (input.schoolId) {
      const [school] = await this.db.select({ id: schools.id }).from(schools).where(eq(schools.id, input.schoolId));
      if (!school) throw apiError(HttpStatus.BAD_REQUEST, 'unknown-school');
    }
    const [emailTaken] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${input.email.toLowerCase()}`);
    if (emailTaken) throw apiError(HttpStatus.CONFLICT, 'email-taken', 'This email already has an account');

    const { result } = await this.accounts.create(
      { name: input.name, group: input.role, email: input.email },
      async (tx, { sub, username }) => {
        const [user] = await tx
          .insert(users)
          .values({ cognitoSub: sub, username, email: input.email, name: input.name, roles: [input.role], status: 'invited' })
          .returning();
        if (input.schoolId) await tx.insert(schoolMembers).values({ schoolId: input.schoolId, userId: user.id });
        return user;
      },
    );
    return this.toUser(result);
  }

  private toSchool(school: typeof schools.$inferSelect, classroomCount: number, studentCount: number): School {
    return {
      id: school.id,
      name: school.name,
      city: school.city,
      status: school.status,
      contactEmail: school.contactEmail,
      classrooms: classroomCount,
      students: studentCount,
    };
  }

  private toUser(u: typeof users.$inferSelect): AdminUser {
    return {
      id: u.id,
      name: u.name,
      login: u.email ?? u.username,
      roles: u.roles,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
    };
  }
}
