import Link from 'next/link';
import { Lume } from './Lume';
import { IconChevron, IconClock } from './Icons';
import { asset } from '@/lib/asset';
import { discoveryCount, type CatalogCourse } from '@/lib/catalog';

/** The course cover art; a course without one gets a dark cover with shapes in its color (and Lume, once available). */
export function CourseCover({ course }: { course: CatalogCourse }) {
  if (course.cover) {
    return (
      <div className="cover cover-art" aria-hidden="true">
        <img
          src={asset(`/courses/${course.id}.webp`)}
          srcSet={`${asset(`/courses/${course.id}-704.webp`)} 704w, ${asset(`/courses/${course.id}.webp`)} 1408w`}
          sizes="(max-width: 700px) 100vw, 460px"
          width={1408}
          height={704}
          alt=""
          loading="lazy"
        />
        {course.status !== 'available' && <span className="tag tag-on-dark">Em breve</span>}
      </div>
    );
  }
  return (
    <div className={`cover cover-${course.color}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      {course.status === 'available' ? <Lume pose="principal" size={160} /> : <span className="tag tag-on-dark">Em breve</span>}
    </div>
  );
}

export function CourseCard({ course, href = `/courses/${course.id}` }: { course: CatalogCourse; href?: string }) {
  const lessons = course.manifest?.lessons;
  const minutes = lessons?.reduce((t, l) => t + l.minutes, 0);
  return (
    <Link href={href} className="course-card">
      <CourseCover course={course} />
      <div className="body">
        <span className="tag">
          {course.ageRange[0]} a {course.ageRange[1]} anos
        </span>
        <h3>{course.title}</h3>
        <p>{course.summary}</p>
        <p className="topics">
          <b>Tópicos:</b> {course.skills.join(', ')}
        </p>
        <div className="foot">
          <span>
            <IconClock size={16} />
            {lessons ? `${lessons.length} aulas · ${discoveryCount(course)} descobertas · uns ${minutes} min` : 'Em breve'}
          </span>
          <span className="link-arrow">
            {course.status === 'available' ? 'Explorar curso' : 'Saber mais'}
            <IconChevron />
          </span>
        </div>
      </div>
    </Link>
  );
}
