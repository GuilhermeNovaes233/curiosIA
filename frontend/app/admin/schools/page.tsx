import { PageHead } from '@/components/PortalShell';
import { requireRole } from '@/lib/session';
import { listSchools } from '@/lib/data';
import { isStaticDemo } from '@/lib/config';
import { SCHOOL_STATUS } from '../labels';
import { NewSchoolForm } from './NewSchoolForm';

export const metadata = { title: 'Escolas' };

export default async function SchoolsAdmin({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { created } = isStaticDemo ? {} : await searchParams;
  const session = await requireRole('admin', '/login');
  const schools = await listSchools(session);
  return (
    <>
      <PageHead title="Escolas" subtitle={`${schools.length} escolas cadastradas.`} />
      {created && (
        <div className="alert alert-ok" style={{ marginBottom: 20 }}>
          Escola cadastrada.
        </div>
      )}
      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Escola</th>
                <th>Cidade</th>
                <th>Contato</th>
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
                    <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>
                  </td>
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
      <section className="panel">
        <div className="panel-head">
          <h2>Cadastrar escola</h2>
        </div>
        <NewSchoolForm />
      </section>
    </>
  );
}
