import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IconCheck, IconLock } from '@/components/Icons';
import { ProgressBar } from '@/components/Avatar';
import { requireRole } from '@/lib/session';
import { getStudentMe } from '@/lib/data';
import { COURSES, getCourse } from '@/lib/catalog';
import { isStaticDemo } from '@/lib/config';
import { courseProgress, nextLesson, percent } from '@/lib/progress';

// Only the static demo prerenders pages; in the real app this page is always rendered per request.
export const generateStaticParams = isStaticDemo
  ? async () => COURSES.filter((c) => c.manifest).map((c) => ({ courseId: c.id }))
  : undefined;

export default async function CourseMap({ params }: { params: Promise<{ courseId: string }> }) {
  const course = getCourse((await params).courseId);
  if (!course?.manifest) notFound();
  const session = await requireRole('student', '/login/student');
  const me = await getStudentMe(session);
  if (!me) notFound();
  const progress = courseProgress(me, course.id);
  const next = nextLesson(course, progress);
  const pct = percent(course, progress);

  return (
    <>
      <section className="welcome" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <div className="breadcrumb">
            <Link href="/student">Início</Link>
          </div>
          <h1>{course.title}</h1>
          <p>
            {progress.completedLessons.length} de {course.manifest.lessons.length} aulas · {progress.discoveries.length} descobertas
          </p>
          <div style={{ maxWidth: 420, marginTop: 14 }}>
            <ProgressBar value={pct} label={`${pct}% do curso`} tone="orange" />
          </div>
        </div>
      </section>

      <ol className="map" aria-label="Aulas do curso">
        {course.manifest.lessons.map((lesson, i) => {
          const done = progress.completedLessons.includes(lesson.id);
          const now = next?.id === lesson.id;
          const href = `/student/play/${course.id}/${lesson.id}`;
          const state = done ? 'Feita' : now ? 'Sua próxima aula' : 'Bloqueada: termine a anterior';
          return (
            <li key={lesson.id} className="stop">
              {i < course.manifest!.lessons.length - 1 && (
                // Stops are 128px tall and alternate by 140px: node centre (48, 64) to the next one.
                <svg className="trail" aria-hidden="true">
                  <line x1="48" y1="64" x2={i % 2 ? -92 : 188} y2="192" />
                </svg>
              )}
              {done || now ? (
                <Link href={href} className={`node ${done ? 'node-done' : 'node-now'}`} aria-label={`Aula ${i + 1}: ${lesson.title}. ${state}`}>
                  {done ? <IconCheck size={40} /> : i + 1}
                </Link>
              ) : (
                <span className="node node-locked" aria-label={`Aula ${i + 1}: ${lesson.title}. ${state}`}>
                  <IconLock size={32} />
                </span>
              )}
              <div>
                <h3>{lesson.title}</h3>
                <p>
                  {state} · {lesson.minutes} min
                </p>
                {done && (
                  <Link href={href} style={{ fontSize: '0.95rem' }}>
                    Jogar de novo
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
