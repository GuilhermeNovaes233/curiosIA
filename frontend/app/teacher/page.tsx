import Link from 'next/link';
import { PageHead } from '@/components/PortalShell';
import { ProgressBar } from '@/components/Avatar';
import { IconSchool } from '@/components/Icons';
import { requireRole } from '@/lib/session';
import { listClassrooms } from '@/lib/data';
import { getCourse } from '@/lib/catalog';
import { courseProgress, lastActivity, percent } from '@/lib/progress';

export const metadata = { title: 'Minhas turmas' };

const WEEK = 7 * 86_400_000;

export default async function TeacherHome() {
  const session = await requireRole('teacher', '/login');
  const classrooms = await listClassrooms(session);

  return (
    <>
      <PageHead
        title="Minhas turmas"
        subtitle={`Olá, ${session.name.split(' ')[0]}. Aqui está o andamento de cada turma.`}
        actions={
          classrooms.length > 0 && (
            <Link href="/teacher/classrooms/new" className="btn btn-small">
              Nova turma
            </Link>
          )
        }
      />
      {classrooms.length === 0 ? (
        <div className="panel empty">
          <span className="icon-square sq-green">
            <IconSchool />
          </span>
          <h2>Crie sua primeira turma</h2>
          <p>Depois é só cadastrar os alunos. Cada um recebe um login simples, sem e-mail.</p>
          <Link href="/teacher/classrooms/new" className="btn">
            Nova turma
          </Link>
        </div>
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Turma</th>
                  <th>Curso</th>
                  <th className="num">Alunos</th>
                  <th>Progresso médio</th>
                  <th className="num">Parados há mais de 7 dias</th>
                </tr>
              </thead>
              <tbody>
                {classrooms.map((c) => {
                  const course = getCourse(c.courseId);
                  const avg = course && c.students.length
                    ? Math.round(c.students.reduce((t, s) => t + percent(course, courseProgress(s, c.courseId)), 0) / c.students.length)
                    : 0;
                  const idle = c.students.filter((s) => {
                    const last = lastActivity(s);
                    return !last || Date.now() - Date.parse(last) > WEEK;
                  }).length;
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/teacher/classrooms/${c.id}`} style={{ fontWeight: 900 }}>
                          {c.name}
                        </Link>
                        <div className="muted" style={{ fontSize: '0.85rem' }}>
                          {c.schoolName}
                        </div>
                      </td>
                      <td>{course?.title ?? c.courseId}</td>
                      <td className="num">{c.students.length}</td>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          <ProgressBar value={avg} label={`Progresso médio de ${c.name}`} />
                          <span className="muted">{avg}%</span>
                        </div>
                      </td>
                      <td className="num">{idle ? <span className="tag tag-soon">{idle}</span> : <span className="muted">0</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
