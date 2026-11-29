'use client';

import { useActionState, useState } from 'react';
import { inviteAdultAction, type AdminFormState } from '../actions';
import { SubmitButton } from '@/components/SubmitButton';

export function InviteForm({ schools }: { schools: { id: string; name: string }[] }) {
  const [state, action] = useActionState<AdminFormState, FormData>(inviteAdultAction, {});
  const [role, setRole] = useState('teacher');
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
          <input className="input" name="name" required maxLength={80} />
        </label>
        <label className="field">
          <span>E-mail</span>
          <input className="input" name="email" type="email" required />
        </label>
        <label className="field">
          <span>Perfil</span>
          <select className="select" name="role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="teacher">Professor</option>
            <option value="guardian">Responsável</option>
            <option value="admin">Administração</option>
          </select>
        </label>
        {role === 'teacher' && (
          <label className="field">
            <span>Escola</span>
            <select className="select" name="schoolId" required defaultValue="">
              <option value="" disabled>
                Escolha
              </option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div>
        <SubmitButton className="btn btn-small" pendingText="Enviando…">
          Enviar convite
        </SubmitButton>
      </div>
    </form>
  );
}
