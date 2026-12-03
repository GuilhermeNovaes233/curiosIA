import Link from 'next/link';
import { Bipo } from '@/components/Bipo';
import { ProgressBar } from '@/components/Avatar';
import { CourseCover } from '@/components/CourseCard';
import { IconStar } from '@/components/Icons';
import { requireRole } from '@/lib/session';
import { getStudentMe } from '@/lib/data';
import { COURSES, DISCOVERIES } from '@/lib/catalog';
import { courseProgress, nextLesson, percent, studentCourses } from '@/lib/progress';

export const metadata = { title: 'Início' };

export default async function StudentHome() {
  const session = await requireRole('student', '/login/student');
  const me = await getStudentMe(session);
  const name = (me?.name ?? session.name).split(' ')[0];
  const courses = me ? studentCourses(me) : [];
  const current = courses[0];
  const progress = me && current ? courseProgress(me, current.id) : null;
  const next = current && progress ? nextLesson(current, progress) : null;
  const found = me?.progress.flatMap((p) => p.discoveries) ?? [];
  const soon = COURSES.filter((c) => c.status === 'soon');

  return (
    <>
      <section className="welcome">
        <Bipo size={140} mood="happy" bob />
        <div>
          <h1>Oi, {name}!</h1>
          {next ? (
            <>
              <p>
                Sua próxima aula é <strong>{next.title}</strong>. Leva uns {next.minutes} minutos.
              </p>
              <div className="row">
                <Link href={`/student/play/${current.id}/${next.id}`} className="btn btn-orange btn-big">
                  {progress?.completedLessons.length ? 'Continuar' : 'Começar a primeira aula'}
                </Link>
                <Link href={`/student/courses/${current.id}`} className="btn btn-light btn-big">
                  Ver o mapa
                </Link>
              </div>
              {!progress?.completedLessons.length && (
                <p className="muted">
                  Primeira vez usando um computador? <Link href="/student/warmup">Faça o treino do mouse</Link> antes da aula.
                </p>
              )}
            </>
          ) : current ? (
            <p>Você terminou {current.title}! O Bipo está orgulhoso. Que tal rever suas descobertas?</p>
          ) : (
            <p>Ainda não tem nenhum curso aqui. Peça para quem criou sua conta liberar um curso.</p>
          )}
        </div>
      </section>

      {me && courses.length > 0 && (
        <section className="kid-section">
          <h2>Meus cursos</h2>
          <div className="course-grid">
            {courses.map((c) => {
              const p = courseProgress(me, c.id);
              const pct = percent(c, p);
              return (
                <Link key={c.id} href={`/student/courses/${c.id}`} className="course-card">
                  <CourseCover course={c} />
                  <div className="body">
                    <h3>{c.title}</h3>
                    <span className="meta">
                      {p.completedLessons.length} de {c.manifest?.lessons.length ?? 0} aulas
                    </span>
                    <ProgressBar value={pct} label={`${pct}% de ${c.title}`} tone="orange" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="kid-section">
        <div className="row" style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: '1.6rem' }}>Últimas descobertas</h2>
          <span className="spacer" />
          <Link href="/student/discoveries">Ver o caderno inteiro</Link>
        </div>
        {found.length ? (
          <div className="stickers">
            {found
              .slice(-3)
              .reverse()
              .map((d) => (
                <article key={d} className="sticker">
                  <span className="seal">
                    <IconStar />
                  </span>
                  <h3>{DISCOVERIES[d]?.title ?? d}</h3>
                  <p>{DISCOVERIES[d]?.text}</p>
                </article>
              ))}
          </div>
        ) : (
          <p className="muted">Cada aula esconde descobertas. A primeira está te esperando na aula 1.</p>
        )}
      </section>

      {soon.length > 0 && (
        <section className="kid-section">
          <h2>Vem aí</h2>
          <div className="course-grid">
            {soon.map((c) => (
              <div key={c.id} className="course-card" style={{ opacity: 0.85 }}>
                <CourseCover course={c} size={72} />
                <div className="body">
                  <span className="tag tag-soon">Em breve</span>
                  <h3>{c.title}</h3>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
