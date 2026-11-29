import type { Role } from '@curiosia/contracts';

export const ROLE_LABEL: Record<Role, string> = {
  guardian: 'Responsável',
  teacher: 'Professor',
  student: 'Aluno',
  admin: 'Administração',
};

export const ROLE_HOME: Record<Role, string> = {
  admin: '/admin',
  teacher: '/teacher',
  guardian: '/guardian',
  student: '/student',
};

/** Portal a user lands on after signing in, when they hold several roles. */
const PRIORITY: Role[] = ['admin', 'teacher', 'guardian', 'student'];

export function homeFor(roles: readonly Role[]): string | null {
  const role = PRIORITY.find((r) => roles.includes(r));
  return role ? ROLE_HOME[role] : null;
}

export const PROTECTED_PREFIXES: { prefix: string; role: Role }[] = [
  { prefix: '/student', role: 'student' },
  { prefix: '/guardian', role: 'guardian' },
  { prefix: '/teacher', role: 'teacher' },
  { prefix: '/admin', role: 'admin' },
];

export function loginPathFor(pathname: string): string {
  return pathname.startsWith('/student') ? '/login/student' : '/login';
}

/** Accepts only same-site relative paths, so `?next=` cannot redirect elsewhere. */
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  return value;
}
