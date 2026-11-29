import Link from 'next/link';
import { demoSignInAction } from '@/lib/actions/auth';
import { isStaticDemo } from '@/lib/config';
import { ROLE_HOME, ROLE_LABEL } from '@/lib/roles';
import type { Role } from '@curiosia/contracts';

/** Shown only in demo mode: dev without Cognito, or the static demo on GitHub Pages. */
export function DemoSignIn({ roles, next }: { roles: Role[]; next?: string }) {
  if (isStaticDemo) {
    return (
      <div className="demo-box">
        <strong>Versão de demonstração</strong>
        <p className="muted" style={{ fontSize: '0.95rem' }}>
          Aqui não há login de verdade. Veja os portais com dados de exemplo:
        </p>
        <div className="row">
          {roles.map((r) => (
            <Link key={r} href={ROLE_HOME[r]} className="btn btn-light btn-small">
              {ROLE_LABEL[r]}
            </Link>
          ))}
        </div>
      </div>
    );
  }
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
