import Link from 'next/link';
import { PageHead } from '@/components/PortalShell';
import { requireRole } from '@/lib/session';
import { getAdminOverview, listSchools } from '@/lib/data';
import { SCHOOL_STATUS } from './labels';

export const metadata = { title: 'Visão geral' };

const n = (v: number) => v.toLocaleString('pt-BR');

export default async function AdminHome() {
  const session = await requireRole('admin', '/login');
  const [overview, schools] = await Promise.all([getAdminOverview(session), listSchools(session)]);
  return (
    <>
      <PageHead title="Visão geral" subtitle="Como a plataforma está sendo usada." />
      <div className="figures">
        <div className="figure">
          <strong>{n(overview.schools)}</strong>
          <span>escolas</span>
        </div>
        <div className="figure">
          <strong>{n(overview.classrooms)}</strong>
          <span>turmas</span>
        </div>
        <div className="figure">
          <strong>{n(overview.students)}</strong>
          <span>alunos</span>
        </div>
        <div className="figure">
          <strong>{n(overview.activeStudentsLast7Days)}</strong>
          <span>alunos ativos nos últimos 7 dias</span>
        </div>
        <div className="figure">
          <strong>{n(overview.lessonsCompletedLast7Days)}</strong>
          <span>aulas concluídas nos últimos 7 dias</span>
        </div>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Escolas</h2>
          <span className="spacer" />
          <Link href="/admin/schools">Gerenciar escolas</Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Escola</th>
                <th>Cidade</th>
                <th>Situação</th>
                <th className="num">Turmas</th>
                <th className="num">Alunos</th>
              </tr>
            </thead>
            <tbody>
              {schools.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 800 }}>{s.name}</td>
                  <td>{s.city}</td>
                  <td>
                    <span className={`tag ${SCHOOL_STATUS[s.status].tag}`}>{SCHOOL_STATUS[s.status].label}</span>
                  </td>
                  <td className="num">{s.classrooms}</td>
                  <td className="num">{s.students}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
