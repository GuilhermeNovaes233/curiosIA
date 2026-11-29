import Link from 'next/link';
import { Bipo } from './Bipo';
import { discoveryCount, type CatalogCourse } from '@/lib/catalog';

export function CourseCover({ course, size = 96 }: { course: CatalogCourse; size?: number }) {
  return (
    <div className={`cover cover-${course.color}`}>
      <Bipo size={size} mood={course.status === 'available' ? 'happy' : 'thinking'} />
    </div>
  );
}

export function CourseCard({ course, href = `/courses/${course.id}` }: { course: CatalogCourse; href?: string }) {
  const lessons = course.manifest?.lessons.length;
  return (
    <Link href={href} className="course-card">
      <CourseCover course={course} />
      <div className="body">
        <div className="row">
          {course.status === 'available' ? <span className="tag">Disponível</span> : <span className="tag tag-soon">Em breve</span>}
          <span className="meta">
            {course.ageRange[0]} a {course.ageRange[1]} anos
          </span>
        </div>
        <h3>{course.title}</h3>
        <p className="muted">{course.summary}</p>
        {lessons ? (
          <span className="meta">
            {lessons} aulas · {discoveryCount(course)} descobertas
          </span>
        ) : null}
      </div>
    </Link>
  );
}
