import type { CourseProgress, Student } from '@curiosia/contracts';
import { getCourse, type CatalogCourse } from './catalog';

export function courseProgress(student: Student, courseId: string): CourseProgress {
  return student.progress.find((p) => p.courseId === courseId) ?? { courseId, completedLessons: [], discoveries: [] };
}

export function percent(course: CatalogCourse, progress: CourseProgress): number {
  const total = course.manifest?.lessons.length ?? 0;
  return total ? Math.round((progress.completedLessons.length / total) * 100) : 0;
}

/** First lesson not yet completed, or null when the course is finished. */
export function nextLesson(course: CatalogCourse, progress: CourseProgress) {
  return course.manifest?.lessons.find((l) => !progress.completedLessons.includes(l.id)) ?? null;
}

export function lastActivity(student: Student): string | undefined {
  return student.progress
    .map((p) => p.lastActivityAt)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);
}

const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

export function relativeDay(iso: string | undefined): string {
  if (!iso) return 'Ainda não começou';
  const days = Math.round((Date.parse(iso) - Date.now()) / 86_400_000);
  return rtf.format(days, 'day').replace(/^./, (c) => c.toUpperCase());
}

export function age(birthYear: number): number {
  return new Date().getFullYear() - birthYear;
}

/** Courses the student has progress in, plus the published ones they have not started. */
export function studentCourses(student: Student) {
  const ids = new Set(student.progress.map((p) => p.courseId));
  const fromProgress = [...ids].map(getCourse).filter((c): c is CatalogCourse => !!c);
  return fromProgress.length ? fromProgress : [getCourse('forest-guardians')!];
}
