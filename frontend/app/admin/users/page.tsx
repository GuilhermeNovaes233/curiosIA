import Link from 'next/link';
import { ROLES, type Role } from '@curiosia/contracts';
import { PageHead } from '@/components/PortalShell';
import { requireRole } from '@/lib/session';
import { listSchools, listUsers } from '@/lib/data';
import { ROLE_LABEL } from '@/lib/roles';
import { isStaticDemo } from '@/lib/config';
import { USER_STATUS, date } from '../labels';
import { InviteForm } from './InviteForm';

export const metadata = { title: 'Usuários' };

type Search = Promise<{ role?: string; invited?: string }>;

export default async function UsersAdmin({ searchParams }: { searchParams: Search }) {
  const { role, invited } = isStaticDemo ? {} : await searchParams;
  const filter = (ROLES as readonly string[]).includes(role ?? '') ? (role as Role) : null;
  const session = await requireRole('admin', '/login');
  const [users, schools] = await Promise.all([listUsers(session), listSchools(session)]);
  const shown = filter ? users.filter((u) => u.roles.includes(filter)) : users;

  return (
    <>
      <PageHead title="Usuários" subtitle="Adultos entram por convite. Alunos são criados por responsáveis e professores." />
      {invited && (
        <div className="alert alert-ok" style={{ marginBottom: 20 }}>
          Convite enviado. A pessoa recebe um e-mail com a senha provisória.
        </div>
      )}
      <section className="panel">
        {!isStaticDemo && (
          <nav className="row" aria-label="Filtrar por perfil" style={{ marginBottom: 16 }}>
            <Link href="/admin/users" className={`btn btn-small${filter ? ' btn-light' : ''}`}>
              Todos ({users.length})
            </Link>
            {ROLES.map((r) => (
              <Link key={r} href={`/admin/users?role=${r}`} className={`btn btn-small${filter === r ? '' : ' btn-light'}`}>
                {ROLE_LABEL[r]} ({users.filter((u) => u.roles.includes(r)).length})
              </Link>
            ))}
          </nav>
        )}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Login</th>
                <th>Perfil</th>
                <th>Situação</th>
                <th>Desde</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 800 }}>{u.name}</td>
                  <td className="muted">{u.login}</td>
                  <td>{u.roles.map((r) => ROLE_LABEL[r]).join(', ')}</td>
                  <td>
                    <span className={`tag ${USER_STATUS[u.status].tag}`}>{USER_STATUS[u.status].label}</span>
                  </td>
                  <td className="muted">{date(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>Convidar adulto</h2>
        </div>
        <InviteForm schools={schools.map((s) => ({ id: s.id, name: s.name }))} />
      </section>
    </>
  );
}
