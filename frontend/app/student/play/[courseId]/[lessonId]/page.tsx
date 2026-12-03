import { notFound, redirect } from 'next/navigation';
import { LessonPlayer } from '@/components/LessonPlayer';
import { requireRole } from '@/lib/session';
import { getStudentMe } from '@/lib/data';
import { COURSES, DISCOVERIES, getCourse, lessonPackageUrl } from '@/lib/catalog';
import { coursesUrl, isStaticDemo } from '@/lib/config';
import { courseProgress, nextLesson } from '@/lib/progress';

export const metadata = { title: 'Aula' };

// Only the static demo prerenders pages; in the real app this page is always rendered per request.
export const generateStaticParams = isStaticDemo
  ? async () => COURSES.flatMap((c) => (c.manifest?.lessons ?? []).map((l) => ({ courseId: c.id, lessonId: l.id })))
  : undefined;

export default async function PlayPage({ params }: { params: Promise<{ courseId: string; lessonId: string }> }) {
  const { courseId, lessonId } = await params;
  const course = getCourse(courseId);
  const lessons = course?.manifest?.lessons ?? [];
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (!course || index < 0) notFound();

  const session = await requireRole('student', '/login/student');
  const me = await getStudentMe(session);
  if (!me) notFound();
  const progress = courseProgress(me, course.id);
  const lesson = lessons[index];
  const completed = progress.completedLessons.includes(lesson.id);
  const upNext = nextLesson(course, progress);
  // Lessons open in order: a completed one (to replay) or the next one.
  // (The static demo opens any lesson: there is no server to check progress.)
  if (!isStaticDemo && !completed && upNext?.id !== lesson.id) redirect(`/student/courses/${course.id}`);

  const following = lessons[index + 1];
  const phases = lessons.map((l) => ({
    title: l.title,
    state: l.id === lesson.id ? ('now' as const) : progress.completedLessons.includes(l.id) ? ('done' as const) : ('locked' as const),
  }));
  return (
    <LessonPlayer
      courseId={course.id}
      courseTitle={course.title}
      phases={phases}
      phaseNumber={index + 1}
      lessonId={lesson.id}
      lessonTitle={lesson.title}
      src={`${lessonPackageUrl(coursesUrl, course)}#lesson=${encodeURIComponent(lesson.id)}`}
      found={progress.discoveries}
      discoveryTitles={Object.fromEntries(lesson.discoveries.map((d) => [d, DISCOVERIES[d]?.title ?? d]))}
      mapHref={`/student/courses/${course.id}`}
      nextHref={following ? `/student/play/${course.id}/${following.id}` : null}
    />
  );
}
