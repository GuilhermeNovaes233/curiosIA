import { IconStar } from '@/components/Icons';
import { requireRole } from '@/lib/session';
import { getStudentMe } from '@/lib/data';
import { COURSES, DISCOVERIES } from '@/lib/catalog';

export const metadata = { title: 'Caderno de descobertas' };

export default async function DiscoveriesPage() {
  const session = await requireRole('student', '/login/student');
  const me = await getStudentMe(session);
  const found = new Set(me?.progress.flatMap((p) => p.discoveries) ?? []);
  const courses = COURSES.filter((c) => c.manifest);

  return (
    <>
      <section className="welcome" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <h1>Caderno de descobertas</h1>
          <p>
            Você já tem {found.size} {found.size === 1 ? 'figurinha' : 'figurinhas'}. Cada aula libera novas.
          </p>
        </div>
      </section>
      {courses.map((course) => (
        <section key={course.id} className="kid-section">
          <h2>{course.title}</h2>
          <div className="stickers">
            {course.manifest!.lessons.flatMap((lesson) =>
              lesson.discoveries.map((d) =>
                found.has(d) ? (
                  <article key={d} className="sticker">
                    <span className="seal">
                      <IconStar />
                    </span>
                    <h3>{DISCOVERIES[d]?.title ?? d}</h3>
                    <p>{DISCOVERIES[d]?.text}</p>
                  </article>
                ) : (
                  <article key={d} className="sticker sticker-locked">
                    <span className="seal" aria-hidden="true">
                      ?
                    </span>
                    <h3>Ainda escondida</h3>
                    <p className="muted">Está na aula “{lesson.title}”.</p>
                  </article>
                ),
              ),
            )}
          </div>
        </section>
      ))}
    </>
  );
}
