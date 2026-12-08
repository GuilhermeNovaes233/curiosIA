'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { createChildAction, type ChildFormState } from '../../actions';
import { SubmitButton } from '@/components/SubmitButton';

export function NewChildForm() {
  const [state, action] = useActionState<ChildFormState, FormData>(createChildAction, {});
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => thisYear - 8 - i);

  return (
    <form action={action} className="form-grid">
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="form-grid-2">
        <label className="field">
          <span>Nome</span>
          <input className="input" name="name" required maxLength={80} autoComplete="off" />
          <small>É assim que ele vai ser chamado nas aulas. Pode ser só o primeiro nome.</small>
        </label>
        <label className="field">
          <span>Ano de nascimento</span>
          <select className="select" name="birthYear" required defaultValue="">
            <option value="" disabled>
              Escolha
            </option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-grid-2">
        <label className="field">
          <span>Nome de usuário</span>
          <input
            className="input"
            name="username"
            required
            pattern="[a-z0-9][a-z0-9.]{2,19}"
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="off"
            placeholder="ex.: lia.souza"
          />
          <small>Letras minúsculas, números e pontos. É o que ele digita para entrar.</small>
        </label>
        <label className="field">
          <span>Senha</span>
          <input className="input" name="password" type="password" required minLength={8} autoComplete="new-password" />
          <small>Pelo menos 8 caracteres, com letras minúsculas e números.</small>
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="consent" required />
        <span>
          Sou responsável legal por esta criança ou adolescente e autorizo a CuriosIA a guardar o nome, o ano de nascimento e o
          progresso nas aulas, para que ela use a plataforma. Li a <Link href="/privacy">política de privacidade</Link>.
        </span>
      </label>
      <div className="row">
        <SubmitButton pendingText="Criando…">Criar a conta</SubmitButton>
        <Link href="/guardian">Cancelar</Link>
      </div>
    </form>
  );
}
