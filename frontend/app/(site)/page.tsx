import Link from 'next/link';
import { CourseCard } from '@/components/CourseCard';
import { IconBook, IconChevron, IconHome, IconLeaf, IconSchool, IconShield, IconUsers } from '@/components/Icons';
import { asset } from '@/lib/asset';
import { COURSES } from '@/lib/catalog';

const PILLARS = [
  { icon: <IconBook />, tone: 'blue', title: 'Cursos', text: 'Fases curtas, de uns 5 minutos, em que a criança ensina uma IA e descobre como ela funciona.', link: 'Explorar cursos', href: '/courses' },
  { icon: <IconSchool />, tone: 'green', title: 'Escolas', text: 'Painel do professor, logins sem e-mail e roteiro de conversa para cada aula.', link: 'Conhecer o programa', href: '/schools' },
  { icon: <IconHome />, tone: 'pink', title: 'Famílias', text: 'Você cria a conta do seu filho e acompanha cada descoberta que ele faz.', link: 'Ver os planos', href: '/pricing' },
  { icon: <IconShield />, tone: 'orange', title: 'Segurança', text: 'Sem anúncios, sem chat com desconhecidos e dados guardados no Brasil.', link: 'Ler a política', href: '/privacy' },
];

const VALUES = [
  {
    icon: <IconLeaf />,
    tone: 'orange',
    title: 'A curiosidade vem primeiro',
    text: 'A criança ensina, testa e corrige uma IA antes de qualquer explicação. A teoria chega como resposta a uma pergunta dela.',
  },
  {
    icon: <IconUsers />,
    tone: 'blue',
    title: 'Junto com quem educa',
    text: 'Professores recebem roteiro e painel da turma; famílias acompanham o caderno de descobertas. Ninguém precisa saber programar.',
  },
  {
    icon: <IconShield />,
    tone: 'green',
    title: 'Seguro por padrão',
    text: 'Sem anúncios e sem chat com desconhecidos. Login sem e-mail para a criança e dados guardados no Brasil, seguindo a LGPD.',
  },
];

const AUDIENCE = [
  {
    icon: <IconHome size={34} />,
    title: 'Famílias',
    text: 'Seu filho entra com nome de usuário e senha, sem e-mail nem celular. Você acompanha cada aula pelo painel.',
    cta: 'Ver os planos',
    href: '/pricing',
    art: 'blue',
    photo: { src: '/photos/familia-em-casa', small: 800, width: 1408, height: 704, alt: 'Pai ao lado do filho, que usa o notebook em casa' },
    points: ['Aulas curtas, que cabem numa tarde de semana', 'Andamento de cada aula no painel', 'Sem coleta de dados para publicidade'],
  },
  {
    icon: <IconUsers size={34} />,
    title: 'Professores',
    text: 'Crie a turma, imprima os logins e acompanhe quem começou, quem travou e quem terminou cada aula.',
    cta: 'Começar',
    href: '/schools',
    art: 'pink',
    photo: { src: '/photos/professora-turma', small: 720, width: 1152, height: 864, alt: 'Professora ajudando alunos que usam notebooks em sala de aula' },
    points: ['Painel da turma, aula por aula', 'Logins criados pelo professor', 'Roteiro com perguntas para a conversa'],
  },
  {
    icon: <IconSchool size={34} />,
    title: 'Escolas',
    text: 'Um piloto feito de perto com a coordenação, com relatório do que cada turma descobriu.',
    cta: 'Falar com a CuriosIA',
    href: '/schools#contact',
    art: 'green',
    photo: { src: '/photos/escola-biblioteca', small: 800, width: 1408, height: 704, alt: 'Alunos rindo juntos diante dos notebooks na biblioteca da escola' },
    points: ['Funciona no navegador do laboratório', 'Pensado para a computação na BNCC', 'Dados dos alunos no Brasil, seguindo a LGPD'],
  },
];

export default function HomePage() {
  const course = COURSES.find((c) => c.status === 'available');
  return (
    <>
      <section className="hero hero-home">
        <img
          className="hero-photo"
          src={asset('/photos/hero-alunos.webp')}
          srcSet={`${asset('/photos/hero-alunos-800.webp')} 800w, ${asset('/photos/hero-alunos.webp')} 1344w`}
          sizes="(max-width: 900px) 100vw, 50vw"
          width={1344}
          height={756}
          alt="Três alunos sorrindo, de mochila, na biblioteca da escola"
          fetchPriority="high"
        />
        <div className="wrap">
          <h1>Seu filho já usa IA. Ele também deveria entendê-la.</h1>
          <p className="lede">
            A CuriosIA ensina crianças e adolescentes de 8 a 17 anos a entender como a IA aprende, erra e decide, com aulas
            curtas em que eles mexem antes de ouvir a explicação.
          </p>
          <div className="row">
            <Link href="/pricing" className="btn btn-white btn-big">
              Comece com seu filho <IconChevron />
            </Link>
            <Link href="/schools" className="btn btn-dark btn-big">
              Leve para a sua escola <IconChevron />
            </Link>
          </div>
        </div>
      </section>

      {course && (
        <section className="news-band">
          <div className="wrap">
            <IconLeaf size={34} />
            <p>
              <strong>O primeiro curso está no ar: {course.title}.</strong>
              {course.summary}
            </p>
            <Link href={`/courses/${course.id}`} className="btn btn-small">
              Conhecer o curso <IconChevron />
            </Link>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <div className="intro">
            <h2 className="two-tone">
              <span>IA para entender,</span>
              <br />
              não só para usar.
            </h2>
            <p>
              A IA chegou à vida das crianças antes de a escola decidir o que elas deveriam saber sobre ela. A CuriosIA fecha essa
              lacuna com cursos curtos, apoio ao professor e um ambiente seguro para a família.
            </p>
          </div>
          <div className="pillars">
            {PILLARS.map((p) => (
              <div key={p.title} className="pillar">
                <span className={`icon-square sq-${p.tone}`}>{p.icon}</span>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                  <Link href={p.href} className="link-arrow">
                    {p.link} <IconChevron />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="wrap">
          <div className="section-row">
            <h2>Cursos que começam pela curiosidade</h2>
            <Link href="/courses" className="btn btn-big">
              Explore todos os cursos <IconChevron />
            </Link>
          </div>
          <div className="course-grid">
            {COURSES.slice(0, 3).map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        </div>
      </section>

      <section className="navy-band">
        <div className="wrap split">
          <div>
            <p className="overline" style={{ color: 'var(--white)' }}>
              Para professores
            </p>
            <h2 style={{ marginTop: 12 }}>Prepare a primeira aula sem saber programar</h2>
            <p>Uma formação curta antes de começar, roteiro de cada aula com perguntas para a conversa e painel com o andamento da turma.</p>
            <Link href="/schools" className="btn btn-on-dark btn-big" style={{ marginTop: 24 }}>
              Conhecer o programa <IconChevron />
            </Link>
          </div>
          <img
            className="band-photo"
            src={asset('/photos/professora-turma.webp')}
            srcSet={`${asset('/photos/professora-turma-720.webp')} 720w, ${asset('/photos/professora-turma.webp')} 1152w`}
            sizes="(max-width: 900px) 100vw, 560px"
            width={1152}
            height={864}
            alt="Professora ajudando alunos que usam notebooks em sala de aula"
            loading="lazy"
          />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Como funciona</h2>
            <p>Aulas pensadas para quem nunca programou.</p>
          </div>
          <ul className="stats">
            <li>
              <strong>~5</strong>
              <span>Minutos por fase</span>
              <p>A criança mexe primeiro e a explicação vem como resposta à curiosidade.</p>
            </li>
            <li>
              <strong>{course?.manifest?.lessons.length ?? 6}</strong>
              <span>Fases no primeiro curso</span>
              <p>Cada fase termina numa descoberta guardada no caderno do aluno.</p>
            </li>
            <li>
              <strong>0</strong>
              <span>Anúncios e chats</span>
              <p>O aluno conversa só com os personagens do curso.</p>
            </li>
            <li>
              <strong>100%</strong>
              <span>No navegador</span>
              <p>Computador, Chromebook ou tablet. Nada para instalar.</p>
            </li>
          </ul>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap audience">
          {AUDIENCE.map((a) => (
            <div key={a.title} className="audience-row">
              <div className="text">
                {a.icon}
                <div>
                  <h2>{a.title}</h2>
                  <p>{a.text}</p>
                  <Link href={a.href} className="btn btn-light">
                    {a.cta} <IconChevron />
                  </Link>
                </div>
              </div>
              <div className={`art art-${a.art} art-photo`}>
                <img
                  src={asset(`${a.photo.src}.webp`)}
                  srcSet={`${asset(`${a.photo.src}-${a.photo.small}.webp`)} ${a.photo.small}w, ${asset(`${a.photo.src}.webp`)} ${a.photo.width}w`}
                  sizes="(max-width: 900px) 100vw, 560px"
                  width={a.photo.width}
                  height={a.photo.height}
                  alt={a.photo.alt}
                  loading="lazy"
                />
                <ul>
                  {a.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section section-alt about" id="quem-somos">
        <div className="wrap about-grid">
          <div className="about-copy">
            <p className="overline">Quem somos</p>
            <h2 className="two-tone">
              <span>Uma escola de IA feita no Brasil</span> para crianças que perguntam “por quê?”
            </h2>
            <p>
              As crianças já conversam com a IA todos os dias. A CuriosIA existe para que elas entendam o que está do outro lado:
              como a máquina aprende, por que ela erra e quem decide no fim.
            </p>
            <p>
              Criamos os cursos, preparamos os professores e cuidamos do ambiente. A família e a escola acompanham cada
              descoberta.
            </p>
          </div>
          <ul className="about-values">
            {VALUES.map((v) => (
              <li key={v.title}>
                <span className={`icon-square sq-${v.tone}`}>{v.icon}</span>
                <div>
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="wrap closing">
          <h2>Comece pelo primeiro curso</h2>
          <p>Crie a conta do seu filho em dois minutos, ou leve a CuriosIA para as turmas da sua escola.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link href="/pricing" className="btn btn-big">
              Ver os planos <IconChevron />
            </Link>
            <Link href="/schools" className="btn btn-dark btn-big">
              Sou de uma escola <IconChevron />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
