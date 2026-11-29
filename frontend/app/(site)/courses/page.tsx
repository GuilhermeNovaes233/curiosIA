import type { Metadata } from 'next';
import { CourseCard } from '@/components/CourseCard';
import { COURSES } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Cursos' };

export default function CoursesPage() {
  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="wrap">
        <div className="section-head">
          <h1>Cursos</h1>
          <p>Cada curso é uma sequência de aulas curtas. O aluno avança no próprio ritmo, e cada aula libera uma descoberta.</p>
        </div>
        <div className="course-grid">
          {COURSES.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      </div>
    </section>
  );
}
