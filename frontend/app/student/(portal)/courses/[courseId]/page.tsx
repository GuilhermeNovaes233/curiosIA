import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IconCheck, IconLock, IconStar } from '@/components/Icons';
import { Bipo } from '@/components/Bipo';
import { requireRole } from '@/lib/session';
import { getStudentMe } from '@/lib/data';
import { COURSES, getCourse } from '@/lib/catalog';
import { isStaticDemo } from '@/lib/config';
import { courseProgress, nextLesson } from '@/lib/progress';

// Only the static demo prerenders pages; in the real app this page is always rendered per request.
export const generateStaticParams = isStaticDemo
  ? async () => COURSES.filter((c) => c.manifest).map((c) => ({ courseId: c.id }))
  : undefined;

/**
 * A course is a mission: a short run of phases (one per lesson) the student plays in order.
 * Same layout for every course; the content comes from the course manifest.
 */
export default async function MissionPage({ params }: { params: Promise<{ courseId: string }> }) {
  const course = getCourse((await params).courseId);
  if (!course?.manifest) notFound();
  const session = await requireRole('student', '/login/student');
  const me = await getStudentMe(session);
  if (!me) notFound();
  const progress = courseProgress(me, course.id);
  const next = nextLesson(course, progress);
  const lessons = course.manifest.lessons;
  const number = COURSES.filter((c) => c.manifest).findIndex((c) => c.id === course.id) + 1;
  const minutes = lessons.reduce((sum, l) => sum + l.minutes, 0);
  const doneCount = progress.completedLessons.length;
  const nextIndex = next ? lessons.findIndex((l) => l.id === next.id) : -1;

  return (
    <>
      <section className="mission-hero">
        <div className="mission-copy">
          <div className="row" style={{ gap: 10 }}>
            <span className="mission-tag">MISSÃO {number}</span>
            <span className="mission-meta">
              {lessons.length} fases · uns {minutes} minutos
            </span>
          </div>
          <h1>{course.title}</h1>
          <p>{course.summary}</p>
          <div className="row">
            {next ? (
              <Link href={`/student/play/${course.id}/${next.id}`} className="btn btn-big mission-cta">
                {doneCount ? `Continuar: fase ${nextIndex + 1}` : 'Começar a missão'}
              </Link>
            ) : (
              <span className="mission-done">
                <IconCheck size={26} /> Missão cumprida!
              </span>
            )}
          </div>
        </div>
        <div className="mission-bipo" aria-hidden>
          <div className="chat">
            <span>{doneCount ? `Já fizemos ${doneCount} de ${lessons.length} fases!` : 'Oi! Eu sou o Bipo.'}</span>
            <span>{next ? `Agora é a fase ${nextIndex + 1}: ${next.title}.` : 'Você completou tudo. Bate aqui!'}</span>
          </div>
          <Bipo size={230} mood={next ? (doneCount ? 'happy' : 'curious') : 'celebrating'} />
        </div>
      </section>

      <div className="mission-progress" aria-label={`${doneCount} de ${lessons.length} fases feitas, ${progress.discoveries.length} descobertas`}>
        {lessons.map((l) => (
          <span key={l.id} className={progress.completedLessons.includes(l.id) ? 'on' : ''} />
        ))}
        <b>
          {doneCount} de {lessons.length} fases
        </b>
        <b className="row" style={{ gap: 6 }}>
          <IconStar size={20} /> {progress.discoveries.length} descobertas
        </b>
      </div>

      <ol className="phases" aria-label="Fases da missão">
        {lessons.map((lesson, i) => {
          const done = progress.completedLessons.includes(lesson.id);
          const now = next?.id === lesson.id;
          const href = `/student/play/${course.id}/${lesson.id}`;
          const state = done ? 'Feita' : now ? 'Sua próxima fase' : 'Bloqueada: termine a anterior';
          const label = `Fase ${i + 1}: ${lesson.title}. ${state}`;
          const body = (
            <>
              <span className="phase-dot">{done ? <IconCheck size={30} /> : now ? i + 1 : <IconLock size={24} />}</span>
              <span className="phase-n">FASE {i + 1}</span>
              <span className="phase-title">{lesson.title}</span>
              <span className="phase-meta">
                {done ? 'Feita · jogar de novo' : now ? `Agora · ${lesson.minutes} min` : `${lesson.minutes} min`}
              </span>
            </>
          );
          return (
            <li key={lesson.id}>
              {done || now ? (
                <Link href={href} className={`phase ${done ? 'phase-done' : 'phase-now'}`} aria-label={label}>
                  {body}
                </Link>
              ) : (
                <span className="phase phase-locked" aria-label={label}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="muted" style={{ marginTop: 18 }}>
        <Link href="/student">Voltar ao início</Link>
      </p>
    </>
  );
}
