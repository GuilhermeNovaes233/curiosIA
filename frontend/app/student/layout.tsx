import { requireRole } from '@/lib/session';

// Every page under /student requires the student role (the middleware already sent
// anonymous visitors to /login/student; this verifies the token signature and role).
// Pages render in parallel with layouts, so each page that reads data calls requireRole too.
export default async function StudentGuard({ children }: { children: React.ReactNode }) {
  await requireRole('student', '/login/student');
  return children;
}
