import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CourseCover } from '@/components/CourseCard';
import { IconChevron } from '@/components/Icons';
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
      <section className="hero">
        <div className="wrap hero-split">
          <div>
            <div className="breadcrumb">
              <Link href="/courses" style={{ color: 'var(--white)' }}>
                Todos os cursos
              </Link>
            </div>
            <h1>{course.title}</h1>
            <p className="lede">{course.summary}</p>
            <p className="lede" style={{ fontWeight: 700, marginTop: 12 }}>
              {course.ageRange[0]} a {course.ageRange[1]} anos
              {lessons.length ? ` · ${lessons.length} aulas · uns ${Math.round(minutes / 5) * 5} minutos no total` : ' · em breve'}
            </p>
            <div className="row">
              {course.status === 'available' ? (
                <>
                  <Link href="/pricing" className="btn btn-white btn-big">
                    Começar em família <IconChevron />
                  </Link>
                  <Link href="/schools" className="btn btn-dark btn-big">
                    Usar na escola <IconChevron />
                  </Link>
                </>
              ) : (
                <Link href="/courses" className="btn btn-white btn-big">
                  Ver os cursos disponíveis <IconChevron />
                </Link>
              )}
            </div>
          </div>
          <div className="hero-art">
            <CourseCover course={course} />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div>
            <h2>{lessons.length ? 'As aulas' : 'O que vem por aí'}</h2>
            {lessons.length ? (
              <ol className="lesson-list" style={{ marginTop: 24 }}>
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
              <p className="muted" style={{ marginTop: 16 }}>
                Este curso está em produção. Os alunos de escolas parceiras testam as primeiras aulas antes de todo mundo.
              </p>
            )}
          </div>
          <div className="card">
            <h3>O que seu filho vai entender</h3>
            <ul className="ticks">
              {course.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
