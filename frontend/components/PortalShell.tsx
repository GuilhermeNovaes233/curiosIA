import Link from 'next/link';
import { Logo } from './Logo';
import { NavLink } from './NavLink';
import { IconMenu } from './Icons';
import { Avatar } from './Avatar';
import { signOutAction } from '@/lib/actions/auth';
import { ROLE_HOME, ROLE_LABEL } from '@/lib/roles';
import { isStaticDemo } from '@/lib/config';
import type { Session } from '@/lib/session';
import type { Role } from '@curiosia/contracts';

export interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
}

/** Layout of the adult portals (guardian, teacher, admin): navy bar on top, menu folded on mobile. */
export function PortalShell({ session, role, nav, children }: { session: Session; role: Role; nav: NavItem[]; children: React.ReactNode }) {
  const otherPortals = session.roles.filter((r) => r !== role && r !== 'student');
  const links = (
    <>
      {nav.map((item) => (
        <NavLink key={item.href} href={item.href} exact={item.exact}>
          {item.icon}
          {item.label}
        </NavLink>
      ))}
      {otherPortals.map((r) => (
        <Link key={r} href={ROLE_HOME[r]}>
          Ir para {ROLE_LABEL[r]}
        </Link>
      ))}
    </>
  );
  const signOut = isStaticDemo ? (
    <Link href="/">Sair da demonstração</Link>
  ) : (
    <form action={signOutAction}>
      <button className="btn-link" type="submit">
        Sair
      </button>
    </form>
  );
  return (
    <div className="portal">
      <header className="app-bar">
        <div className="inner">
          <Logo href={ROLE_HOME[role]} tone="dark" />
          <span className="area-tag">
            {ROLE_LABEL[role].toUpperCase()}
            {session.demo ? ' · DEMONSTRAÇÃO' : ''}
          </span>
          <nav aria-label="Menu do portal">{links}</nav>
          <div className="who">
            <Avatar name={session.name} color="purple" />
            <strong>{session.name}</strong>
            {signOut}
          </div>
          <details className="menu">
            <summary aria-label="Abrir menu">
              <IconMenu />
            </summary>
            <nav aria-label="Menu do portal">
              {links}
              {signOut}
            </nav>
          </details>
        </div>
      </header>
      <main className="portal-main" id="content">
        {children}
      </main>
    </div>
  );
}

export function PageHead({ title, subtitle, actions, crumb }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode; crumb?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {crumb && <div className="breadcrumb">{crumb}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
