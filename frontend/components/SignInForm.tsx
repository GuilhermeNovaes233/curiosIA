'use client';

import { useActionState } from 'react';
import { newPasswordAction, signInAction, type FormState } from '@/lib/actions/auth';
import { SubmitButton } from './SubmitButton';

const COPY = {
  adult: { user: 'E-mail ou usuário', userHint: undefined, password: 'Senha', autocomplete: 'username' },
  student: { user: 'Seu nome de usuário', userHint: 'Quem criou sua conta te passou. Ex.: lia.souza', password: 'Sua senha', autocomplete: 'username' },
};

export function SignInForm({ audience, next }: { audience: 'adult' | 'student'; next?: string }) {
  const [state, signIn] = useActionState<FormState, FormData>(signInAction, {});
  const [pwState, setPassword] = useActionState<FormState, FormData>(newPasswordAction, {});
  const copy = COPY[audience];

  if (state.step === 'new-password' && !pwState.error?.startsWith('O tempo')) {
    return (
      <form action={setPassword} className="form-grid">
        <div className="alert alert-info">
          {audience === 'student'
            ? 'Primeira vez aqui! Crie uma senha só sua. Não conte para ninguém.'
            : 'Primeiro acesso: crie a sua senha definitiva.'}
        </div>
        {pwState.error && (
          <div className="alert alert-error" role="alert">
            {pwState.error}
          </div>
        )}
        <label className="field">
          <span>Nova senha</span>
          <input className="input" type="password" name="password" autoComplete="new-password" required minLength={8} autoFocus />
          <small>Pelo menos 8 caracteres, com letras minúsculas e números.</small>
        </label>
        <label className="field">
          <span>Repita a nova senha</span>
          <input className="input" type="password" name="confirm" autoComplete="new-password" required minLength={8} />
        </label>
        <SubmitButton className="btn btn-big" pendingText="Salvando…">
          Salvar senha e entrar
        </SubmitButton>
      </form>
    );
  }

  const error = state.error ?? pwState.error;
  return (
    <form action={signIn} className="form-grid">
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <input type="hidden" name="next" value={next ?? ''} />
      <label className="field">
        <span>{copy.user}</span>
        <input
          className="input"
          name="username"
          autoComplete={copy.autocomplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.username}
          autoFocus
        />
        {copy.userHint && <small>{copy.userHint}</small>}
      </label>
      <label className="field">
        <span>{copy.password}</span>
        <input className="input" type="password" name="password" autoComplete="current-password" required />
      </label>
      <SubmitButton className={`btn btn-big${audience === 'student' ? ' btn-orange' : ''}`} pendingText="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
}
