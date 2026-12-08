import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthLayout } from '@/components/AuthLayout';
import { SignInForm } from '@/components/SignInForm';
import { DemoSignIn } from '@/components/DemoSignIn';
import { isDemoMode, isStaticDemo } from '@/lib/config';
import { getSession } from '@/lib/session';
import { homeFor, safeNext } from '@/lib/roles';

export const metadata: Metadata = { title: 'Área do aluno' };

export default async function StudentLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = isStaticDemo ? {} : await searchParams;
  const session = await getSession();
  const home = session && homeFor(session.roles);
  if (home) redirect(safeNext(next) ?? home);

  return (
    <AuthLayout variant="student" title="A Lume está te esperando!" pitch="Entre para continuar de onde você parou.">
      <h1>Oi! Vamos entrar?</h1>
      <p className="lede">Use o nome de usuário e a senha que você recebeu.</p>
      <SignInForm audience="student" next={safeNext(next) ?? undefined} />
      <div className="auth-links">
        <span className="muted">Esqueceu a senha? Peça para o seu responsável ou professor criar uma nova.</span>
        <span className="muted">
          É adulto? <Link href="/login">Entre aqui</Link>
        </span>
      </div>
      {isDemoMode && <DemoSignIn roles={['student']} next={safeNext(next) ?? undefined} />}
    </AuthLayout>
  );
}
