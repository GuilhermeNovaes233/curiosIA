'use client';

import { useActionState, useEffect, useState } from 'react';
import { resetStudentPasswordAction, type ResetPasswordState } from '../../actions';
import { SubmitButton } from '@/components/SubmitButton';

/**
 * "Nova senha" for one student: asks for confirmation (the current password stops
 * working), then shows the new temporary password once, in the row.
 */
export function ResetPasswordButton({ classroomId, studentId, firstName }: { classroomId: string; studentId: string; firstName: string }) {
  const [state, action] = useActionState<ResetPasswordState, FormData>(resetStudentPasswordAction, {});
  const [step, setStep] = useState<'idle' | 'confirm' | 'shown'>('idle');

  useEffect(() => {
    if (state.reset) setStep('shown');
  }, [state]);

  if (step === 'shown' && state.reset) {
    return (
      <div className="reset-result" role="status">
        <dl className="credential credential-small">
          <dt>Usuário</dt>
          <dd>{state.reset.username}</dd>
          <dt>Senha provisória</dt>
          <dd>{state.reset.temporaryPassword}</dd>
        </dl>
        <p className="muted">
          Entregue para {firstName}. No próximo acesso, será preciso criar uma senha nova. Esta senha não aparece de novo.
        </p>
        <button type="button" className="btn-link" onClick={() => setStep('idle')}>
          Fechar
        </button>
      </div>
    );
  }

  if (step === 'confirm') {
    return (
      <form action={action} className="reset-confirm">
        <input type="hidden" name="classroomId" value={classroomId} />
        <input type="hidden" name="studentId" value={studentId} />
        <p>A senha atual de {firstName} vai parar de funcionar.</p>
        {state.error && (
          <p className="alert alert-error" role="alert">
            {state.error}
          </p>
        )}
        <div className="row">
          <SubmitButton className="btn btn-small" pendingText="Gerando…">
            Gerar nova senha
          </SubmitButton>
          <button type="button" className="btn-link" onClick={() => setStep('idle')}>
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <button type="button" className="btn btn-light btn-small" onClick={() => setStep('confirm')} aria-label={`Nova senha para ${firstName}`}>
      Nova senha
    </button>
  );
}
