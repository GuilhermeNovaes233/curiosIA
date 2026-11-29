import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bipo } from '@/components/Bipo';
import { COURSES, DISCOVERIES, getCourse } from '@/lib/catalog';

export function generateStaticParams() {
  return COURSES.map((c) => ({ courseId: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const course = getCourse((await params).courseId);
  return { title: course?.title ?? 'Curso' };
}

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const course = getCourse((await params).courseId);
  if (!course) notFound();
  const lessons = course.manifest?.lessons ?? [];
  const minutes = lessons.reduce((t, l) => t + l.minutes, 0);

  return (
    <>
      <section className={`section cover-${course.color}`} style={{ paddingBlock: 56, color: course.color === 'yellow' ? 'var(--ink)' : 'var(--white)' }}>
        <div className="wrap split">
          <div className="stack">
            <div className="breadcrumb">
              <Link href="/courses" style={{ color: 'inherit' }}>
                Cursos
              </Link>
            </div>
            <h1>{course.title}</h1>
            <p style={{ fontSize: '1.2rem', maxWidth: '40ch' }}>{course.summary}</p>
            <p style={{ fontWeight: 900 }}>
              {course.ageRange[0]} a {course.ageRange[1]} anos
              {lessons.length ? ` · ${lessons.length} aulas · cerca de ${Math.round(minutes / 5) * 5} minutos no total` : ''}
            </p>
          </div>
          <div style={{ justifySelf: 'center' }}>
            <Bipo size={200} mood={course.status === 'available' ? 'happy' : 'thinking'} bob />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split" style={{ alignItems: 'start' }}>
          <div className="stack">
            <h2>{lessons.length ? 'As aulas' : 'O que vem por aí'}</h2>
            {lessons.length ? (
              <ol className="lesson-list">
                {lessons.map((l, i) => (
                  <li key={l.id}>
                    <span className="state">{i + 1}</span>
                    <div>
                      <strong>{l.title}</strong>
                      <p className="muted" style={{ fontSize: '0.95rem' }}>
                        Descobre: {l.discoveries.map((d) => DISCOVERIES[d]?.title ?? d).join('; ')}
                      </p>
                    </div>
                    <span className="muted">{l.minutes} min</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">
                Este curso está em produção. Os alunos de escolas parceiras testam as primeiras aulas antes de todo mundo.
              </p>
            )}
          </div>
          <div className="panel stack">
            <h3>O que seu filho vai entender</h3>
            <ul className="ticks">
              {course.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <div className="row" style={{ marginTop: 24 }}>
              {course.status === 'available' ? (
                <>
                  <Link href="/pricing" className="btn">
                    Começar em família
                  </Link>
                  <Link href="/schools" className="btn btn-light">
                    Usar na escola
                  </Link>
                </>
              ) : (
                <Link href="/courses/teach-the-robot" className="btn">
                  Conhecer o curso disponível
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
