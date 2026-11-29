import { PortalShell } from '@/components/PortalShell';
import { IconHome, IconPlus, IconUser } from '@/components/Icons';
import { requireRole } from '@/lib/session';

export default async function GuardianLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('guardian', '/login');
  return (
    <PortalShell
      session={session}
      role="guardian"
      nav={[
        { href: '/guardian', label: 'Meus filhos', icon: <IconHome />, exact: true },
        { href: '/guardian/children/new', label: 'Adicionar filho', icon: <IconPlus /> },
        { href: '/guardian/account', label: 'Minha conta', icon: <IconUser /> },
      ]}
    >
      {children}
    </PortalShell>
  );
}
