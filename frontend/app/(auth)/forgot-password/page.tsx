import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthLayout } from '@/components/AuthLayout';
import { ForgotPasswordForm } from '@/components/ForgotPasswordForm';
import { isDemoMode } from '@/lib/config';

export const metadata: Metadata = { title: 'Esqueci minha senha' };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout variant="adult" title="Acontece com todo mundo" pitch="Enviamos um código para o seu e-mail e você cria uma senha nova.">
      <h1>Esqueci minha senha</h1>
      <p className="lede">Para responsáveis e professores. Alunos pedem uma senha nova para quem criou a conta.</p>
      {isDemoMode && (
        <div className="alert alert-info" style={{ marginTop: 20 }}>
          No modo demonstração não há e-mail. Configure o Cognito para testar esta tela.
        </div>
      )}
      <ForgotPasswordForm />
      <div className="auth-links">
        <Link href="/login">Voltar para o login</Link>
      </div>
    </AuthLayout>
  );
}
