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
  if (typeof m.type !== 'string' || !LESSON_MESSAGE_TYPES.has(m.type)) return false;
  if (typeof m.course !== 'string' || typeof m.lesson !== 'string') return false;
  if (m.type === 'ready') return typeof m.version === 'string';
  if (m.type === 'discovery') return typeof m.discovery === 'string';
  if (m.type === 'save') return 'state' in m;
  return true;
}

/* ------------------------------------------------------------------ */
/* API payloads used by the portals. The backend implements these     */
/* routes; until it does, the frontend serves demo data in dev.       */
/* ------------------------------------------------------------------ */

/** GET /api/me/profile */
export interface Profile {
  id: string;
  name: string;
  username: string;
  email?: string;
  roles: Role[];
}

/** Progress of one student in one course. */
export interface CourseProgress {
  courseId: string;
  completedLessons: string[];
  discoveries: string[];
  lastActivityAt?: string;
}

export interface Student {
  id: string;
  name: string;
  username: string;
  birthYear: number;
  /** Avatar color key, chosen by the student. */
  avatar: AvatarColor;
  progress: CourseProgress[];
}

export const AVATAR_COLORS = ['purple', 'orange', 'yellow', 'green', 'blue', 'pink'] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

/** GET /api/guardian/children, POST /api/guardian/children */
export interface NewChild {
  name: string;
  birthYear: number;
  username: string;
  password: string;
  /** The guardian confirmed the LGPD consent for this child (art. 14). */
  consent: true;
}

/** POST /api/guardian/children/:id/password: the guardian sets a new password for their child. */
export interface ChildPasswordChange {
  password: string;
}

/** How many children a family account can have. */
export const MAX_CHILDREN_PER_GUARDIAN = 3;

export interface Classroom {
  id: string;
  name: string;
  schoolId: string;
  schoolName: string;
  grade: string;
  courseId: string;
  students: Student[];
}

/** POST /api/teacher/classrooms */
export interface NewClassroom {
  name: string;
  grade: string;
  courseId: string;
  /** Needed only when the teacher belongs to more than one school. */
  schoolId?: string;
}

/** POST /api/teacher/classrooms/:id/students (temporary password returned once) */
export interface NewClassroomStudent {
  name: string;
  birthYear: number;
}

export interface CreatedStudentLogin {
  student: Student;
  username: string;
  temporaryPassword: string;
}

/** POST /api/teacher/classrooms/:id/students/:studentId/password: a new temporary password, shown once. */
export interface StudentPasswordReset {
  username: string;
  temporaryPassword: string;
}

/** Error body of the API: `code` is stable, `message` is for logs. */
export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
}

export type SchoolStatus = 'pilot' | 'active' | 'paused';

export interface School {
  id: string;
  name: string;
  city: string;
  status: SchoolStatus;
  classrooms: number;
  students: number;
  contactEmail: string;
}

export type NewSchool = Pick<School, 'name' | 'city' | 'status' | 'contactEmail'>;

export type UserStatus = 'active' | 'invited' | 'disabled';

export interface AdminUser {
  id: string;
  name: string;
  login: string;
  roles: Role[];
  status: UserStatus;
  createdAt: string;
}

/** POST /api/admin/users (Cognito AdminCreateUser + invitation email) */
export interface NewAdult {
  name: string;
  email: string;
  role: Exclude<Role, 'student'>;
  schoolId?: string;
}

/** GET /api/admin/overview */
export interface AdminOverview {
  schools: number;
  classrooms: number;
  students: number;
  activeStudentsLast7Days: number;
  lessonsCompletedLast7Days: number;
}

/** POST /api/student/progress: what the lesson player reports. */
export type ProgressEvent =
  | { type: 'discovery'; courseId: string; lessonId: string; discovery: string }
  | { type: 'completed'; courseId: string; lessonId: string }
  | { type: 'save'; courseId: string; lessonId: string; state: unknown };
