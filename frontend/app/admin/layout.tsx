import { PortalShell } from '@/components/PortalShell';
import { IconBook, IconChart, IconSchool, IconUsers } from '@/components/Icons';
import { requireRole } from '@/lib/session';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('admin', '/login');
  return (
    <PortalShell
      session={session}
      role="admin"
      nav={[
        { href: '/admin', label: 'Visão geral', icon: <IconChart />, exact: true },
        { href: '/admin/schools', label: 'Escolas', icon: <IconSchool /> },
        { href: '/admin/users', label: 'Usuários', icon: <IconUsers /> },
        { href: '/admin/courses', label: 'Cursos', icon: <IconBook /> },
      ]}
    >
      {children}
    </PortalShell>
  );
}
