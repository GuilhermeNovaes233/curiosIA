'use client';

import { useActionState } from 'react';
import { createSchoolAction, type AdminFormState } from '../actions';
import { SubmitButton } from '@/components/SubmitButton';

export function NewSchoolForm() {
  const [state, action] = useActionState<AdminFormState, FormData>(createSchoolAction, {});
  return (
    <form action={action} className="form-grid">
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="form-grid-2">
        <label className="field">
          <span>Nome da escola</span>
          <input className="input" name="name" required maxLength={120} />
        </label>
        <label className="field">
          <span>Cidade</span>
          <input className="input" name="city" required maxLength={80} defaultValue="São Paulo" />
        </label>
        <label className="field">
          <span>E-mail da coordenação</span>
          <input className="input" name="contactEmail" type="email" required />
        </label>
        <label className="field">
          <span>Situação</span>
          <select className="select" name="status" defaultValue="pilot">
            <option value="pilot">Piloto</option>
            <option value="active">Ativa</option>
            <option value="paused">Pausada</option>
          </select>
        </label>
      </div>
      <div>
        <SubmitButton className="btn btn-small" pendingText="Salvando…">
          Cadastrar escola
        </SubmitButton>
      </div>
    </form>
  );
}
