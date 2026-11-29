import { PortalShell } from '@/components/PortalShell';
import { IconHome, IconPlus } from '@/components/Icons';
import { requireRole } from '@/lib/session';

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('teacher', '/login');
  return (
    <PortalShell
      session={session}
      role="teacher"
      nav={[
        { href: '/teacher', label: 'Minhas turmas', icon: <IconHome />, exact: true },
        { href: '/teacher/classrooms/new', label: 'Nova turma', icon: <IconPlus /> },
      ]}
    >
      {children}
    </PortalShell>
  );
}
