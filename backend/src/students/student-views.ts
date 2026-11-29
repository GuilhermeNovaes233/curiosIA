import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { CourseProgress, Student } from '@curiosia/contracts';
import type { Db } from '../database/database';
import { classrooms, classroomStudents, discoveries, lessonProgress, students, users } from '../database/schema';
import type { CourseCatalog } from '../courses/catalog';

/**
 * Builds the Student payload (contracts) for many students with four queries,
 * whatever their number. Courses come from the student's classrooms plus any
 * course they have progress in.
 */
export async function loadStudents(db: Db, catalog: CourseCatalog, ids: string[]): Promise<Student[]> {
  if (ids.length === 0) return [];

  const [people, progressRows, discoveryRows, classroomCourses] = await Promise.all([
    db
      .select({ id: users.id, name: users.name, username: users.username, birthYear: students.birthYear, avatar: students.avatar })
      .from(students)
      .innerJoin(users, eq(users.id, students.userId))
      .where(inArray(students.userId, ids)),
    db.select().from(lessonProgress).where(inArray(lessonProgress.studentId, ids)),
    db.select().from(discoveries).where(inArray(discoveries.studentId, ids)).orderBy(discoveries.foundAt),
    db
      .select({ studentId: classroomStudents.studentId, courseId: classrooms.courseId })
      .from(classroomStudents)
      .innerJoin(classrooms, eq(classrooms.id, classroomStudents.classroomId))
      .where(and(inArray(classroomStudents.studentId, ids), isNull(classrooms.archivedAt))),
  ]);

  const byStudent = new Map<string, Map<string, CourseProgress & { last: number }>>();
  const entry = (studentId: string, courseId: string) => {
    const courses = byStudent.get(studentId) ?? new Map();
    byStudent.set(studentId, courses);
    let p = courses.get(courseId);
    if (!p) courses.set(courseId, (p = { courseId, completedLessons: [], discoveries: [], last: 0 }));
    return p;
  };

  for (const row of classroomCourses) entry(row.studentId, row.courseId);
  for (const row of progressRows.sort(
    (a, b) => catalog.lessonIndex(a.courseId, a.lessonId) - catalog.lessonIndex(b.courseId, b.lessonId),
  )) {
    const p = entry(row.studentId, row.courseId);
    if (row.completedAt) p.completedLessons.push(row.lessonId);
    p.last = Math.max(p.last, row.updatedAt.getTime());
  }
  for (const row of discoveryRows) {
    const p = entry(row.studentId, row.courseId);
    p.discoveries.push(row.discoveryId);
    p.last = Math.max(p.last, row.foundAt.getTime());
  }

  const order = new Map(ids.map((id, i) => [id, i]));
  return people
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .map((person) => ({
      ...person,
      progress: [...(byStudent.get(person.id)?.values() ?? [])].map(({ last, ...p }) => ({
        ...p,
        lastActivityAt: last ? new Date(last).toISOString() : undefined,
      })),
    }));
}
