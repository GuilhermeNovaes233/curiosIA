import { demoSignInAction } from '@/lib/actions/auth';
import { ROLE_LABEL } from '@/lib/roles';
import type { Role } from '@curiosia/contracts';

/** Shown only in demo mode (dev without Cognito). */
export function DemoSignIn({ roles, next }: { roles: Role[]; next?: string }) {
  return (
    <form action={demoSignInAction} className="demo-box">
      <strong>Modo demonstração</strong>
      <p className="muted" style={{ fontSize: '0.95rem' }}>
        O Cognito não está configurado neste ambiente. Entre com um perfil de exemplo:
      </p>
      <input type="hidden" name="next" value={next ?? ''} />
      <div className="row">
        {roles.map((r) => (
          <button key={r} type="submit" name="role" value={r} className="btn btn-light btn-small">
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>
    </form>
  );
}
