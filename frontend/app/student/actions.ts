'use server';

import type { ProgressEvent } from '@curiosia/contracts';
import { getCourse } from '@/lib/catalog';
import { recordProgress } from '@/lib/data';
import { requireRole } from '@/lib/session';

/** Called by the lesson player. The iframe is untrusted, so everything is checked against the course manifest. */
export async function recordProgressAction(event: ProgressEvent): Promise<{ ok: boolean }> {
  const session = await requireRole('student', '/login/student');
  const lesson = getCourse(event.courseId)?.manifest?.lessons.find((l) => l.id === event.lessonId);
  if (!lesson) return { ok: false };
  if (event.type === 'discovery' && !lesson.discoveries.includes(event.discovery)) return { ok: false };
  if (event.type === 'save' && JSON.stringify(event.state ?? null).length > 32_000) return { ok: false };
  await recordProgress(session, event);
  return { ok: true };
}
