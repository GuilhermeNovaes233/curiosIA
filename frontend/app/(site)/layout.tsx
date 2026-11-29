import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { NavLink } from '@/components/NavLink';
import { IconMenu } from '@/components/Icons';

const NAV = [
  { href: '/courses', label: 'Cursos' },
  { href: '/schools', label: 'Para escolas' },
  { href: '/pricing', label: 'Planos' },
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <Logo />
          <nav className="site-nav" aria-label="Principal">
            {NAV.map((n) => (
              <NavLink key={n.href} href={n.href}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="row header-actions">
            <Link href="/login" className="btn btn-light btn-small">
              Entrar
            </Link>
            <Link href="/login/student" className="btn btn-orange btn-small">
              Sou aluno
            </Link>
          </div>
          <details className="site-menu">
            <summary aria-label="Abrir menu">
              <IconMenu />
            </summary>
            <nav aria-label="Principal">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href}>
                  {n.label}
                </Link>
              ))}
              <Link href="/login">Entrar (responsáveis e escolas)</Link>
              <Link href="/login/student">Sou aluno</Link>
            </nav>
          </details>
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="stack" style={{ '--gap': '12px' } as React.CSSProperties}>
            <Logo mascot={false} />
            <p>Inteligência artificial para crianças e adolescentes de 6 a 17 anos. Feito em São Paulo.</p>
          </div>
          <nav aria-label="Site">
            <Link href="/courses">Cursos</Link>
            <Link href="/schools">Para escolas</Link>
            <Link href="/pricing">Planos</Link>
          </nav>
          <nav aria-label="Conta e privacidade">
            <Link href="/login">Entrar</Link>
            <Link href="/login/student">Área do aluno</Link>
            <Link href="/privacy">Privacidade e LGPD</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
