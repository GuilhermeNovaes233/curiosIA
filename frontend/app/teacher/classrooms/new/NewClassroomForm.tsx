'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { createClassroomAction, type ClassroomFormState } from '../../actions';
import { GRADES } from '../../grades';
import { SubmitButton } from '@/components/SubmitButton';

export function NewClassroomForm({ courses }: { courses: { id: string; title: string; ages: [number, number] }[] }) {
  const [state, action] = useActionState<ClassroomFormState, FormData>(createClassroomAction, {});
  return (
    <form action={action} className="form-grid">
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}
      <label className="field">
        <span>Nome da turma</span>
        <input className="input" name="name" required maxLength={60} placeholder="ex.: 5º ano A" />
      </label>
      <div className="form-grid-2">
        <label className="field">
          <span>Ano</span>
          <select className="select" name="grade" required defaultValue="">
            <option value="" disabled>
              Escolha
            </option>
            {GRADES.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Curso</span>
          <select className="select" name="courseId" required defaultValue={courses[0]?.id}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.ages[0]} a {c.ages[1]} anos)
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <SubmitButton pendingText="Criando…">Criar a turma</SubmitButton>
        <Link href="/teacher">Cancelar</Link>
      </div>
    </form>
  );
}
