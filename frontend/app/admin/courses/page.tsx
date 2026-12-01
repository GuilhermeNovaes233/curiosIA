import { PageHead } from '@/components/PortalShell';
import { COURSES, discoveryCount, lessonPackageUrl } from '@/lib/catalog';
import { coursesUrl } from '@/lib/config';

export const metadata = { title: 'Cursos' };

export default function CoursesAdmin() {
  return (
    <>
      <PageHead
        title="Cursos"
        subtitle="Os cursos publicados vêm de courses/<id>/course.json e são servidos pelo CloudFront."
      />
      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Curso</th>
                <th>Identificador</th>
                <th>Versão</th>
                <th>Idade</th>
                <th className="num">Aulas</th>
                <th className="num">Descobertas</th>
                <th>Situação</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {COURSES.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 800 }}>{c.title}</td>
                  <td className="muted">{c.id}</td>
                  <td>{c.manifest?.version ?? '–'}</td>
                  <td>
                    {c.ageRange[0]} a {c.ageRange[1]}
                  </td>
                  <td className="num">{c.manifest?.lessons.length ?? '–'}</td>
                  <td className="num">{c.manifest ? discoveryCount(c) : '–'}</td>
                  <td>{c.status === 'available' ? <span className="tag tag-ok">Publicado</span> : <span className="tag tag-soon">Em produção</span>}</td>
                  <td>
                    {c.manifest && coursesUrl && (
                      <a href={lessonPackageUrl(coursesUrl, c)!} target="_blank" rel="noreferrer">
                        Abrir pacote
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
