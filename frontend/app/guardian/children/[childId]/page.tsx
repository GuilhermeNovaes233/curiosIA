import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/PortalShell';
import { Avatar, ProgressBar } from '@/components/Avatar';
import { IconStar } from '@/components/Icons';
import { requireRole } from '@/lib/session';
import { getChild } from '@/lib/data';
import { DISCOVERIES } from '@/lib/catalog';
import { appHost, isStaticDemo } from '@/lib/config';
import { DEMO_USERS, demo } from '@/lib/demo';
import { age, courseProgress, lastActivity, nextLesson, percent, relativeDay, studentCourses } from '@/lib/progress';

export const metadata = { title: 'Progresso' };

// Only the static demo prerenders pages; in the real app this page is always rendered per request.
export const generateStaticParams = isStaticDemo
  ? async () => demo.children(DEMO_USERS.guardian.id).map((c) => ({ childId: c.id }))
  : undefined;

type Props = { params: Promise<{ childId: string }>; searchParams: Promise<{ created?: string }> };

export default async function ChildPage({ params, searchParams }: Props) {
  const [{ childId }, { created }] = await Promise.all([params, isStaticDemo ? ({} as { created?: string }) : searchParams]);
  const session = await requireRole('guardian', '/login');
  const child = await getChild(session, childId);
  if (!child) notFound();
  const first = child.name.split(' ')[0];

  return (
    <>
      <PageHead
        crumb={<Link href="/guardian">Meus filhos</Link>}
        title={child.name}
        subtitle={`${age(child.birthYear)} anos · última atividade: ${relativeDay(lastActivity(child)).toLowerCase()}`}
        actions={<Avatar name={child.name} color={child.avatar} large />}
      />
      {created && (
        <div className="alert alert-ok" style={{ marginBottom: 20 }}>
          Conta criada. Agora {first} já pode entrar na área do aluno.
        </div>
      )}

      {studentCourses(child).map((course) => {
        const p = courseProgress(child, course.id);
        const pct = percent(course, p);
        const next = nextLesson(course, p);
        return (
          <section key={course.id} className="panel">
            <div className="panel-head">
              <h2>{course.title}</h2>
              <span className="spacer" />
              <span className="muted">{pct}%</span>
            </div>
            <ProgressBar value={pct} label={`${pct}% de ${course.title}`} />
            <ol className="lesson-list" style={{ marginTop: 12 }}>
              {course.manifest?.lessons.map((l, i) => {
                const done = p.completedLessons.includes(l.id);
                return (
                  <li key={l.id}>
                    <span className={`state${done ? ' state-done' : ''}`}>{i + 1}</span>
                    <span style={{ fontWeight: 800 }}>{l.title}</span>
                    {done ? <span className="tag tag-ok">Feita</span> : next?.id === l.id ? <span className="tag tag-soon">Próxima</span> : <span className="tag tag-muted">A fazer</span>}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      <div className="grid-2" style={{ marginTop: 20 }}>
        <section className="panel">
          <div className="panel-head">
            <h2>O que {first} já descobriu</h2>
          </div>
          {child.progress.flatMap((p) => p.discoveries).length ? (
            <ul className="lesson-list">
              {child.progress
                .flatMap((p) => p.discoveries)
                .map((d) => (
                  <li key={d} style={{ gridTemplateColumns: '32px 1fr' }}>
                    <span className="state" style={{ background: 'var(--yellow)' }}>
                      <IconStar size={16} />
                    </span>
                    <div>
                      <strong>{DISCOVERIES[d]?.title ?? d}</strong>
                      <p className="muted" style={{ fontSize: '0.95rem' }}>
                        {DISCOVERIES[d]?.text}
                      </p>
                    </div>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="muted">Nenhuma descoberta ainda. Elas aparecem aqui assim que {first} fizer a primeira aula.</p>
          )}
        </section>
        <section className="panel stack">
          <h2>Como {first} entra</h2>
          <p className="muted">No computador ou tablet, abra a área do aluno e use:</p>
          <dl className="credential">
            <dt>Endereço</dt>
            <dd>{appHost}/login/student</dd>
            <dt>Usuário</dt>
            <dd>{child.username}</dd>
            <dt>Senha</dt>
            <dd>a que você criou</dd>
          </dl>
          <p className="muted" style={{ fontSize: '0.95rem' }}>
            Esqueceu a senha? Escreva para a CuriosIA pela sua conta e a gente cria uma nova.
          </p>
        </section>
      </div>
    </>
  );
}
