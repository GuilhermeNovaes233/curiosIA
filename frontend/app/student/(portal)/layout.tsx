import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { NavLink } from '@/components/NavLink';
import { Avatar } from '@/components/Avatar';
import { signOutAction } from '@/lib/actions/auth';
import { requireRole } from '@/lib/session';
import { getStudentMe } from '@/lib/data';
import { isStaticDemo } from '@/lib/config';

export default async function StudentPortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('student', '/login/student');
  const me = await getStudentMe(session);
  const firstName = (me?.name ?? session.name).split(' ')[0];
  return (
    <div className="kid">
      <header className="kid-bar">
        <div className="inner">
        <Logo href="/student" tone="dark" mascot />
        <nav aria-label="Menu do aluno">
          <NavLink href="/student" exact>
            Início
          </NavLink>
          <NavLink href="/student/discoveries">Meu caderno</NavLink>
        </nav>
        <div className="row" style={{ gap: 10 }}>
          <Avatar name={me?.name ?? session.name} color={me?.avatar} />
          <span className="kid-name" style={{ fontWeight: 900 }}>
            {firstName}
          </span>
          {isStaticDemo ? (
            <Link href="/" className="btn btn-light btn-small">
              Sair
            </Link>
          ) : (
            <form action={signOutAction}>
              <button type="submit" className="btn btn-light btn-small">
                Sair
              </button>
            </form>
          )}
        </div>
        </div>
      </header>
      <main className="kid-main" id="content">
        {children}
      </main>
    </div>
  );
}
