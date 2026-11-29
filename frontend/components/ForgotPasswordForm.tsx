'use client';

import { useActionState } from 'react';
import { forgotPasswordAction, type FormState } from '@/lib/actions/auth';
import { SubmitButton } from './SubmitButton';

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(forgotPasswordAction, {});
  const confirming = state.step === 'confirm';
  return (
    <form action={action} className="form-grid">
      {state.notice && <div className="alert alert-ok">{state.notice}</div>}
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <input type="hidden" name="step" value={confirming ? 'confirm' : 'request'} />
      <label className="field">
        <span>E-mail</span>
        <input className="input" type="email" name="username" autoComplete="email" required defaultValue={state.username} readOnly={confirming} />
      </label>
      {confirming && (
        <>
          <label className="field">
            <span>Código recebido por e-mail</span>
            <input className="input" name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus />
          </label>
          <label className="field">
            <span>Nova senha</span>
            <input className="input" type="password" name="password" autoComplete="new-password" required minLength={8} />
            <small>Pelo menos 8 caracteres, com letras minúsculas e números.</small>
          </label>
        </>
      )}
      <SubmitButton className="btn btn-big" pendingText="Enviando…">
        {confirming ? 'Trocar a senha' : 'Enviar código'}
      </SubmitButton>
    </form>
  );
}
