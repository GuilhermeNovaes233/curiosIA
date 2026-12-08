import Link from 'next/link';
import { PageHead } from '@/components/PortalShell';
import { Avatar, ProgressBar } from '@/components/Avatar';
import { IconUsers } from '@/components/Icons';
import { requireRole } from '@/lib/session';
import { listChildren } from '@/lib/data';
import { age, courseProgress, lastActivity, nextLesson, percent, relativeDay, studentCourses } from '@/lib/progress';

export const metadata = { title: 'Meus filhos' };

export default async function GuardianHome() {
  const session = await requireRole('guardian', '/login');
  const children = await listChildren(session);

  return (
    <>
      <PageHead
        title={`Olá, ${session.name.split(' ')[0]}`}
        subtitle="Veja o que cada filho já descobriu e qual é a próxima aula."
        actions={
          children.length > 0 && (
            <Link href="/guardian/children/new" className="btn btn-small">
              Adicionar filho
            </Link>
          )
        }
      />
      {children.length === 0 ? (
        <div className="panel empty">
          <span className="icon-square sq-pink">
            <IconUsers />
          </span>
          <h2>Crie a conta do seu filho</h2>
          <p>Você escolhe o nome de usuário e a senha. Ele não precisa de e-mail nem de celular.</p>
          <Link href="/guardian/children/new" className="btn">
            Adicionar filho
          </Link>
        </div>
      ) : (
        <div className="grid-2">
          {children.map((child) => {
            const course = studentCourses(child)[0];
            const p = courseProgress(child, course.id);
            const pct = percent(course, p);
            const next = nextLesson(course, p);
            return (
              <article key={child.id} className="panel stack">
                <div className="person">
                  <Avatar name={child.name} color={child.avatar} large />
                  <div>
                    <h2>{child.name}</h2>
                    <p className="muted">
                      {age(child.birthYear)} anos · usuário {child.username}
                    </p>
                  </div>
                </div>
                <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
                  <div className="row">
                    <strong>{course.title}</strong>
                    <span className="spacer" />
                    <span className="muted">
                      {p.completedLessons.length} de {course.manifest?.lessons.length} aulas
                    </span>
                  </div>
                  <ProgressBar value={pct} label={`${pct}% de ${course.title}`} />
                </div>
                <dl className="form-grid-2" style={{ margin: 0, gap: 8 }}>
                  <div>
                    <dt className="muted">Descobertas</dt>
                    <dd style={{ margin: 0, fontWeight: 900 }}>{p.discoveries.length}</dd>
                  </div>
                  <div>
                    <dt className="muted">Última atividade</dt>
                    <dd style={{ margin: 0, fontWeight: 900 }}>{relativeDay(lastActivity(child))}</dd>
                  </div>
                  <div>
                    <dt className="muted">Próxima aula</dt>
                    <dd style={{ margin: 0, fontWeight: 900 }}>{next?.title ?? 'Curso concluído'}</dd>
                  </div>
                </dl>
                <Link href={`/guardian/children/${child.id}`} className="btn btn-light btn-small" style={{ justifySelf: 'start' }}>
                  Ver o progresso de {child.name.split(' ')[0]}
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
