/**
 * Contracts shared by backend, frontend and courses.
 * Everything that crosses a boundary (the API, the lesson iframe) is defined here.
 */

/** Access roles; they mirror the Cognito groups. */
export const ROLES = ['guardian', 'teacher', 'student', 'admin'] as const;
export type Role = (typeof ROLES)[number];

/** Course manifest (courses/<id>/course.json). */
export interface CourseManifest {
  id: string;
  version: string;
  /** Title shown to students (in Portuguese). */
  title: string;
  ageRange: [number, number];
  bncc: string[];
  lessons: LessonManifest[];
}

export interface LessonManifest {
  id: string;
  title: string;
  minutes: number;
  discoveries: string[];
}

/** Messages the lesson (inside the iframe) sends to the platform. */
export type LessonMessage =
  | { type: 'ready'; course: string; version: string; lesson: string }
  | { type: 'discovery'; course: string; lesson: string; discovery: string }
  | { type: 'save'; course: string; lesson: string; state: unknown }
  | { type: 'completed'; course: string; lesson: string };

/** Messages the platform sends to the lesson. */
export type HostMessage =
  | { type: 'start'; savedState?: unknown; discoveries: string[] }
  | { type: 'pause' };

const LESSON_MESSAGE_TYPES = new Set(['ready', 'discovery', 'save', 'completed']);

/** Minimal validation of messages received through postMessage (never trust the iframe). */
export function isLessonMessage(data: unknown): data is LessonMessage {
  if (typeof data !== 'object' || data === null) return false;
  const m = data as Record<string, unknown>;
  return typeof m.type === 'string' && LESSON_MESSAGE_TYPES.has(m.type) && typeof m.course === 'string';
}
