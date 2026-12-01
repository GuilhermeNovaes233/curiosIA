// Data used by the portals. Each function calls the backend with the user's
// access token; in demo mode it reads the in-memory demo store instead.
// The payload types live in @curiosia/contracts, shared with the backend.
import type {
  AdminOverview,
  AdminUser,
  Classroom,
  CreatedStudentLogin,
  NewAdult,
  NewChild,
  NewClassroom,
  NewClassroomStudent,
  NewSchool,
  ProgressEvent,
  School,
  Student,
  StudentPasswordReset,
} from '@curiosia/contracts';
import { apiUrl } from './config';
import { demo } from './demo';
import type { Session } from './session';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`API ${status}: ${code}`);
  }
}

async function api<T>(session: Session, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const response = await fetch(`${apiUrl}/api${path}`, {
    method: init?.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { code?: string };
    throw new ApiError(response.status, data.code ?? 'error');
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Turns a 404 into null so pages can call notFound(). */
async function orNull<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/* Student */

export async function getStudentMe(session: Session): Promise<Student | null> {
  return session.demo ? demo.student(session.id) : orNull(api<Student>(session, '/student/me'));
}

export async function recordProgress(session: Session, event: ProgressEvent): Promise<void> {
  if (session.demo) return demo.recordProgress(session.id, event);
  await api(session, '/student/progress', { method: 'POST', body: event });
}

/* Guardian */

export async function listChildren(session: Session): Promise<Student[]> {
  return session.demo ? demo.children(session.id) : api<Student[]>(session, '/guardian/children');
}

export async function getChild(session: Session, childId: string): Promise<Student | null> {
  return session.demo
    ? demo.child(session.id, childId)
    : orNull(api<Student>(session, `/guardian/children/${encodeURIComponent(childId)}`));
}

export async function createChild(session: Session, input: NewChild): Promise<Student> {
  if (session.demo) {
    try {
      return demo.createChild(session.id, input);
    } catch (error) {
      throw new ApiError(409, (error as Error).message);
    }
  }
  return api<Student>(session, '/guardian/children', { method: 'POST', body: input });
}

/** The guardian sets a new password for their child (the child keeps it). */
export async function setChildPassword(session: Session, childId: string, password: string): Promise<void> {
  if (session.demo) {
    if (!demo.child(session.id, childId)) throw new ApiError(404, 'child-not-found');
    return;
  }
  await api(session, `/guardian/children/${encodeURIComponent(childId)}/password`, { method: 'POST', body: { password } });
}

/* Teacher */

export async function listClassrooms(session: Session): Promise<Classroom[]> {
  return session.demo ? demo.classrooms(session.id) : api<Classroom[]>(session, '/teacher/classrooms');
}

export async function getClassroom(session: Session, id: string): Promise<Classroom | null> {
  return session.demo
    ? demo.classroom(session.id, id)
    : orNull(api<Classroom>(session, `/teacher/classrooms/${encodeURIComponent(id)}`));
}

export async function createClassroom(session: Session, input: NewClassroom): Promise<Classroom> {
  return session.demo
    ? demo.createClassroom(session.id, input)
    : api<Classroom>(session, '/teacher/classrooms', { method: 'POST', body: input });
}

export async function addClassroomStudent(
  session: Session,
  classroomId: string,
  input: NewClassroomStudent,
): Promise<CreatedStudentLogin> {
  return session.demo
    ? demo.addClassroomStudent(session.id, classroomId, input)
    : api<CreatedStudentLogin>(session, `/teacher/classrooms/${encodeURIComponent(classroomId)}/students`, {
        method: 'POST',
        body: input,
      });
}

/** A new temporary password for a classroom student (shown once; the old one stops working). */
export async function resetStudentPassword(session: Session, classroomId: string, studentId: string): Promise<StudentPasswordReset> {
  if (session.demo) {
    try {
      return demo.resetStudentPassword(session.id, classroomId, studentId);
    } catch {
      throw new ApiError(404, 'student-not-found');
    }
  }
  return api<StudentPasswordReset>(
    session,
    `/teacher/classrooms/${encodeURIComponent(classroomId)}/students/${encodeURIComponent(studentId)}/password`,
    { method: 'POST' },
  );
}

/* Admin */

export async function getAdminOverview(session: Session): Promise<AdminOverview> {
  return session.demo ? demo.overview() : api<AdminOverview>(session, '/admin/overview');
}

export async function listSchools(session: Session): Promise<School[]> {
  return session.demo ? demo.schools() : api<School[]>(session, '/admin/schools');
}

export async function createSchool(session: Session, input: NewSchool): Promise<School> {
  return session.demo ? demo.createSchool(input) : api<School>(session, '/admin/schools', { method: 'POST', body: input });
}

export async function listUsers(session: Session): Promise<AdminUser[]> {
  return session.demo ? demo.users() : api<AdminUser[]>(session, '/admin/users');
}

export async function inviteAdult(session: Session, input: NewAdult): Promise<AdminUser> {
  return session.demo ? demo.inviteAdult(input) : api<AdminUser>(session, '/admin/users', { method: 'POST', body: input });
}
