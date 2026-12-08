import type { Metadata } from 'next';
import { CourseCard } from '@/components/CourseCard';
import { COURSES } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Cursos' };

export default function CoursesPage() {
  return (
    <>
      <section className="hero hero-small">
        <div className="wrap">
          <p className="overline" style={{ color: 'var(--white)' }}>
            Cursos
          </p>
          <h1 style={{ marginTop: 12 }}>Cursos de IA para aprender mexendo</h1>
          <p className="lede">Cada curso é uma sequência de aulas curtas. O aluno avança no próprio ritmo, e cada aula libera uma descoberta.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 56 }}>
        <div className="wrap course-grid">
          {COURSES.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      </section>
    </>
  );
}
