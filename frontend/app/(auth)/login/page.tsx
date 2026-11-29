import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthLayout } from '@/components/AuthLayout';
import { SignInForm } from '@/components/SignInForm';
import { DemoSignIn } from '@/components/DemoSignIn';
import { isDemoMode, isStaticDemo } from '@/lib/config';
import { getSession } from '@/lib/session';
import { homeFor, safeNext } from '@/lib/roles';

export const metadata: Metadata = { title: 'Entrar' };

type Search = Promise<{ next?: string; reset?: string; error?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: Search }) {
  const { next, reset, error } = isStaticDemo ? {} : await searchParams;
  const session = await getSession();
  const home = session && homeFor(session.roles);
  if (home) redirect(safeNext(next) ?? home);

  return (
    <AuthLayout
      variant="adult"
      title="Acompanhe cada descoberta"
      pitch="Responsáveis, professores e a equipe da CuriosIA entram por aqui."
    >
      <h1>Entrar</h1>
      <p className="lede">Para responsáveis e escolas.</p>
      {reset && (
        <div className="alert alert-ok" style={{ marginTop: 20 }}>
          Senha trocada. Entre com a nova senha.
        </div>
      )}
      {error === 'no-role' && (
        <div className="alert alert-error" style={{ marginTop: 20 }}>
          Sua conta ainda não tem acesso a nenhum portal. Fale com quem criou o seu acesso.
        </div>
      )}
      <SignInForm audience="adult" next={safeNext(next) ?? undefined} />
      <div className="auth-links">
        <Link href="/forgot-password">Esqueci minha senha</Link>
        <span className="muted">
          É aluno? <Link href="/login/student">Entre pela área do aluno</Link>
        </span>
        <span className="muted">
          Ainda não tem conta? <Link href="/pricing">Veja os planos</Link>
        </span>
      </div>
      {isDemoMode && <DemoSignIn roles={['guardian', 'teacher', 'admin']} next={safeNext(next) ?? undefined} />}
    </AuthLayout>
  );
}
