'use client';

import { useActionState, useEffect, useRef } from 'react';
import { setChildPasswordAction, type PasswordFormState } from '../../actions';
import { SubmitButton } from '@/components/SubmitButton';

export function ChildPasswordForm({ childId, firstName }: { childId: string; firstName: string }) {
  const [state, action] = useActionState<PasswordFormState, FormData>(setChildPasswordAction, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.done) form.current?.reset();
  }, [state]);

  return (
    <details>
      <summary className="btn-link">Trocar a senha de {firstName}</summary>
      <form ref={form} action={action} className="form-grid" style={{ marginTop: 14 }}>
        {state.done && (
          <div className="alert alert-ok" role="status">
            Senha trocada. Avise {firstName} para usar a nova senha.
          </div>
        )}
        {state.error && (
          <div className="alert alert-error" role="alert">
            {state.error}
          </div>
        )}
        <input type="hidden" name="childId" value={childId} />
        <label className="field">
          <span>Nova senha</span>
          <input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" />
          <small>Pelo menos 8 caracteres, com letras minúsculas e números.</small>
        </label>
        <label className="field">
          <span>Repita a nova senha</span>
          <input className="input" type="password" name="confirm" required minLength={8} autoComplete="new-password" />
        </label>
        <div>
          <SubmitButton className="btn btn-small" pendingText="Salvando…">
            Salvar nova senha
          </SubmitButton>
        </div>
      </form>
    </details>
  );
}
