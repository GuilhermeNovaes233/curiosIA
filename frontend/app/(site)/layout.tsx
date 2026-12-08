import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { NavLink } from '@/components/NavLink';
import { IconChevron, IconMenu } from '@/components/Icons';
import { CONTACT_EMAIL } from '@/lib/site';

const NAV = [
  { href: '/courses', label: 'Cursos' },
  { href: '/pricing', label: 'Famílias' },
  { href: '/schools', label: 'Escolas' },
  { href: '/login/student', label: 'Área do aluno' },
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <Logo tone="dark" />
          <nav className="site-nav" aria-label="Principal">
            {NAV.map((n) => (
              <NavLink key={n.href} href={n.href}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="row header-actions">
            <Link href="/pricing">Planos</Link>
            <Link href="/login" className="btn btn-white btn-small">
              Entrar <IconChevron />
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
              <Link href="/pricing">Planos</Link>
              <Link href="/login">Entrar (responsáveis e escolas)</Link>
            </nav>
          </details>
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div>
            <Logo tone="dark" />
            <p>Escola online de IA para crianças e adolescentes de 8 a 17 anos. Sem anúncios e sem chat com desconhecidos.</p>
          </div>
          <nav aria-label="Cursos">
            <strong>Cursos</strong>
            <Link href="/courses">Todos os cursos</Link>
            <Link href="/courses/forest-guardians">Guardiões da Floresta</Link>
          </nav>
          <nav aria-label="Para quem">
            <strong>Para quem</strong>
            <Link href="/pricing">Famílias</Link>
            <Link href="/schools">Escolas</Link>
            <Link href="/login/student">Área do aluno</Link>
          </nav>
          <nav aria-label="CuriosIA">
            <strong>CuriosIA</strong>
            <Link href="/#quem-somos">Quem somos</Link>
            <Link href="/privacy">Privacidade e LGPD</Link>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </nav>
          <div className="legal">
            <span>© {new Date().getFullYear()} CuriosIA. Feito em São Paulo.</span>
            <span>Dados guardados no Brasil, seguindo a LGPD.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
