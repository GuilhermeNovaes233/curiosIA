import Link from 'next/link';
import { TeachBipo } from '@/components/TeachBipo';
import { CourseCard } from '@/components/CourseCard';
import { Bipo } from '@/components/Bipo';
import { COURSES } from '@/lib/catalog';

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Seu filho não vai só usar IA. Vai entender como ela pensa.</h1>
            <p className="lede">
              Aulas interativas em que crianças e adolescentes de 6 a 17 anos ensinam, testam e corrigem uma inteligência
              artificial. Ninguém decora nada: cada aula termina numa descoberta.
            </p>
            <div className="row">
              <Link href="/courses" className="btn btn-big">
                Ver os cursos
              </Link>
              <Link href="/schools" className="btn btn-light btn-big">
                Levar para minha escola
              </Link>
            </div>
          </div>
          <TeachBipo />
        </div>
      </section>

      <section className="section" style={{ background: 'var(--white)' }}>
        <div className="wrap">
          <div className="section-head">
            <h2>Como é uma aula</h2>
            <p>A explicação vem depois da curiosidade, nunca antes. Entre 15 e 25 minutos, sem instalar nada.</p>
          </div>
          <ol className="steps">
            <li>
              <h3>Experimenta</h3>
              <p>O aluno mexe primeiro: ensina o Bipo com exemplos, aperta botões, vê o que acontece.</p>
            </li>
            <li>
              <h3>Estranha</h3>
              <p>O Bipo erra de um jeito curioso. Por que ele achou que o carro era fruta? Agora o aluno quer saber.</p>
            </li>
            <li>
              <h3>Descobre</h3>
              <p>A explicação chega como resposta, e vira uma figurinha no caderno de descobertas.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Cursos</h2>
            <p>Começamos pelo que toda IA faz: aprender com exemplos. Os próximos cursos chegam ao longo do ano.</p>
          </div>
          <div className="course-grid">
            {COURSES.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split">
          <div className="stack">
            <h2>Para escolas</h2>
            <p className="muted" style={{ fontSize: '1.1rem' }}>
              Uma aula de IA pronta para o laboratório de informática, com o professor no controle da turma.
            </p>
            <Link href="/schools" className="btn btn-orange">
              Conhecer o programa para escolas
            </Link>
          </div>
          <ul className="ticks">
            <li>Painel do professor com o andamento de cada aluno, aula por aula.</li>
            <li>Funciona no navegador do laboratório, no Chromebook ou no tablet.</li>
            <li>Conteúdo pensado para as competências de computação da BNCC.</li>
            <li>Dados dos alunos guardados no Brasil, seguindo a LGPD.</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div style={{ justifySelf: 'center' }}>
            <Bipo size={220} mood="wow" bob />
          </div>
          <div className="stack">
            <h2>Para famílias</h2>
            <ul className="ticks">
              <li>Você cria a conta do seu filho e acompanha cada descoberta que ele faz.</li>
              <li>Sem anúncios, sem chat com desconhecidos, sem coleta de dados para publicidade.</li>
              <li>Aulas curtas, que cabem numa tarde de semana.</li>
            </ul>
            <div className="row">
              <Link href="/pricing" className="btn">
                Ver planos
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
