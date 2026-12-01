import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/PortalShell';
import { Avatar } from '@/components/Avatar';
import { AddStudentForm } from './AddStudentForm';
import { ResetPasswordButton } from './ResetPasswordButton';
import { requireRole } from '@/lib/session';
import { getClassroom } from '@/lib/data';
import { getCourse } from '@/lib/catalog';
import { appHost, isStaticDemo } from '@/lib/config';
import { DEMO_USERS, demo } from '@/lib/demo';
import { courseProgress, lastActivity, nextLesson, relativeDay } from '@/lib/progress';

export const metadata = { title: 'Turma' };

// Only the static demo prerenders pages; in the real app this page is always rendered per request.
export const generateStaticParams = isStaticDemo
  ? async () => demo.classrooms(DEMO_USERS.teacher.id).map((c) => ({ classroomId: c.id }))
  : undefined;

const WEEK = 7 * 86_400_000;

export default async function ClassroomPage({ params }: { params: Promise<{ classroomId: string }> }) {
  const { classroomId } = await params;
  const session = await requireRole('teacher', '/login');
  const classroom = await getClassroom(session, classroomId);
  const course = classroom && getCourse(classroom.courseId);
  if (!classroom || !course?.manifest) notFound();
  const lessons = course.manifest.lessons;

  const rows = classroom.students.map((s) => {
    const p = courseProgress(s, course.id);
    const last = lastActivity(s);
    return { s, p, last, next: nextLesson(course, p), idle: !last || Date.now() - Date.parse(last) > WEEK };
  });
  const finished = rows.filter((r) => !r.next).length;
  const started = rows.filter((r) => r.p.completedLessons.length > 0 || r.p.discoveries.length > 0).length;
  const idle = rows.filter((r) => r.idle).length;

  return (
    <>
      <PageHead
        crumb={<Link href="/teacher">Minhas turmas</Link>}
        title={classroom.name}
        subtitle={`${classroom.schoolName} · ${classroom.grade} · ${course.title}`}
      />
      <div className="figures">
        <div className="figure">
          <strong>{rows.length}</strong>
          <span>alunos</span>
        </div>
        <div className="figure">
          <strong>{started}</strong>
          <span>já começaram</span>
        </div>
        <div className="figure">
          <strong>{finished}</strong>
          <span>terminaram o curso</span>
        </div>
        <div className="figure">
          <strong style={{ color: idle ? 'var(--orange-deep)' : undefined }}>{idle}</strong>
          <span>sem atividade há mais de 7 dias</span>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Alunos</h2>
          <span className="spacer" />
          <span className="row muted" style={{ fontSize: '0.85rem', gap: 14 }}>
            <span className="row" style={{ gap: 6 }}>
              <i className="dot dot-done" /> feita
            </span>
            <span className="row" style={{ gap: 6 }}>
              <i className="dot dot-now" /> próxima
            </span>
          </span>
        </div>
        {rows.length === 0 ? (
          <p className="muted">Nenhum aluno ainda. Cadastre o primeiro logo abaixo.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Aulas</th>
                  <th className="num">Descobertas</th>
                  <th>Última atividade</th>
                  <th>Esqueceu a senha?</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ s, p, last, next, idle }) => (
                  <tr key={s.id}>
                    <td>
                      <div className="person">
                        <Avatar name={s.name} color={s.avatar} />
                        <div>
                          <strong>{s.name}</strong>
                          <div className="muted" style={{ fontSize: '0.85rem' }}>
                            {s.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="dots" aria-label={`${p.completedLessons.length} de ${lessons.length} aulas feitas`}>
                        {lessons.map((l) => (
                          <i
                            key={l.id}
                            title={l.title}
                            className={`dot${p.completedLessons.includes(l.id) ? ' dot-done' : next?.id === l.id ? ' dot-now' : ''}`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="num">{p.discoveries.length}</td>
                    <td>{idle ? <span className="tag tag-soon">{relativeDay(last)}</span> : relativeDay(last)}</td>
                    <td>
                      <ResetPasswordButton classroomId={classroom.id} studentId={s.id} firstName={s.name.split(' ')[0]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Cadastrar aluno</h2>
        </div>
        <AddStudentForm classroomId={classroom.id} loginAddress={`${appHost}/login/student`} />
      </section>
    </>
  );
}
