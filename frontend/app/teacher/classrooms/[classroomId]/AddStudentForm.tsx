'use client';

import { useActionState, useEffect, useRef } from 'react';
import { addStudentAction, type StudentFormState } from '../../actions';
import { SubmitButton } from '@/components/SubmitButton';

export function AddStudentForm({ classroomId, loginAddress }: { classroomId: string; loginAddress: string }) {
  const [state, action] = useActionState<StudentFormState, FormData>(addStudentAction, {});
  const form = useRef<HTMLFormElement>(null);
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => thisYear - 8 - i);

  useEffect(() => {
    if (state.created) form.current?.reset();
  }, [state.created]);

  return (
    <div className="stack">
      {state.created && (
        <div className="stack" role="status">
          <div className="alert alert-ok">
            {state.created.student.name} foi cadastrado. Anote ou imprima o login: a senha provisória só aparece agora.
          </div>
          <dl className="credential">
            <dt>Endereço</dt>
            <dd>{loginAddress}</dd>
            <dt>Usuário</dt>
            <dd>{state.created.username}</dd>
            <dt>Senha provisória</dt>
            <dd>{state.created.temporaryPassword}</dd>
          </dl>
          <p className="muted" style={{ fontSize: '0.9rem' }}>
            No primeiro acesso, o aluno cria a própria senha.
          </p>
        </div>
      )}
      <form ref={form} action={action} className="form-grid">
        {state.error && (
          <div className="alert alert-error" role="alert">
            {state.error}
          </div>
        )}
        <input type="hidden" name="classroomId" value={classroomId} />
        <div className="form-grid-2">
          <label className="field">
            <span>Nome do aluno</span>
            <input className="input" name="name" required maxLength={80} autoComplete="off" />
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
        <div>
          <SubmitButton className="btn btn-small" pendingText="Cadastrando…">
            Cadastrar aluno
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
