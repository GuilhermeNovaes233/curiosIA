import { HttpStatus, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { ProgressEvent, Student } from '@curiosia/contracts';
import { Database } from '../database/database';
import { discoveries, lessonProgress } from '../database/schema';
import { CourseCatalog } from '../courses/catalog';
import type { Account } from '../accounts/accounts';
import { loadStudents } from '../students/student-views';
import { apiError } from '../common/errors';

/** Largest lesson state accepted from a "save" event (serialized JSON). */
export const MAX_SAVED_STATE_BYTES = 32 * 1024;

@Injectable()
export class StudentService {
  constructor(
    private readonly database: Database,
    private readonly catalog: CourseCatalog,
  ) {}

  async me(account: Account): Promise<Student> {
    const [student] = await loadStudents(this.database.db, this.catalog, [account.id]);
    if (!student) throw apiError(HttpStatus.NOT_FOUND, 'student-not-found');
    return student;
  }

  /**
   * Records what the lesson player reports. Events come from an iframe, so every
   * id is checked against the course manifest; repeated events are harmless.
   */
  async recordProgress(account: Account, event: ProgressEvent): Promise<void> {
    const lesson = this.catalog.lesson(event.courseId, event.lessonId);
    if (!lesson) throw apiError(HttpStatus.BAD_REQUEST, 'unknown-lesson');
    if (event.type === 'discovery' && !lesson.discoveries.includes(event.discovery)) {
      throw apiError(HttpStatus.BAD_REQUEST, 'unknown-discovery');
    }
    let state: unknown = undefined;
    if (event.type === 'save') {
      state = event.state ?? null;
      if (Buffer.byteLength(JSON.stringify(state)) > MAX_SAVED_STATE_BYTES) {
        throw apiError(HttpStatus.PAYLOAD_TOO_LARGE, 'state-too-large');
      }
    }

    const key = { studentId: account.id, courseId: event.courseId, lessonId: event.lessonId };
    await this.database.db.transaction(async (tx) => {
      await tx
        .insert(lessonProgress)
        .values({
          ...key,
          state: event.type === 'save' ? state : null,
          completedAt: event.type === 'completed' ? new Date() : null,
        })
        .onConflictDoUpdate({
          target: [lessonProgress.studentId, lessonProgress.courseId, lessonProgress.lessonId],
          set: {
            updatedAt: sql`now()`,
            ...(event.type === 'save' ? { state: sql`excluded.state` } : {}),
            // the first completion counts; replaying a lesson keeps the original date
            ...(event.type === 'completed'
              ? { completedAt: sql`coalesce(${lessonProgress.completedAt}, excluded.completed_at)` }
              : {}),
          },
        });
      if (event.type === 'discovery') {
        await tx
          .insert(discoveries)
          .values({ studentId: account.id, courseId: event.courseId, discoveryId: event.discovery, lessonId: event.lessonId })
          .onConflictDoNothing();
      }
    });
  }
}
