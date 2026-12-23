import type { Metadata } from 'next';
import Link from 'next/link';
import { IconChevron, IconMonitor, IconUsers } from '@/components/Icons';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = { title: 'Para escolas' };

export default function SchoolsPage() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="overline" style={{ color: 'var(--white)' }}>
            Para escolas
          </p>
          <h1 style={{ marginTop: 12 }}>Uma aula de IA que a turma pede para repetir</h1>
          <p className="lede">
            A CuriosIA leva inteligência artificial para o laboratório de informática com aulas prontas, interativas e curtas. O
            professor acompanha cada aluno pelo painel.
          </p>
          <div className="row">
            <a href="#contact" className="btn btn-white btn-big">
              Quero levar para minha escola <IconChevron />
            </a>
            <Link href="/courses" className="btn btn-dark btn-big">
              Ver os cursos <IconChevron />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Como funciona o piloto</h2>
            <p>Estamos começando com poucas escolas em São Paulo, de perto, para ajustar tudo com quem está na sala de aula.</p>
          </div>
          <ol className="numbered">
            <li>
              <h3>Conversa</h3>
              <p>Entendemos as turmas, os horários do laboratório e o que a escola espera do projeto.</p>
            </li>
            <li>
              <h3>Turmas no ar</h3>
              <p>Criamos as turmas com o professor. Cada aluno recebe um login simples, sem e-mail.</p>
            </li>
            <li>
              <h3>Aulas e relatório</h3>
              <p>A turma faz as aulas. A coordenação recebe um relatório com o que cada turma descobriu.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section section-alt">
        <div className="wrap split">
          <div className="card">
            <span className="icon-square sq-blue">
              <IconUsers />
            </span>
            <h3>O que o professor recebe</h3>
            <ul className="ticks">
              <li>Painel da turma: quem começou, quem travou, quem já terminou cada aula.</li>
              <li>Logins dos alunos criados pelo próprio professor, com senha provisória para imprimir.</li>
              <li>Roteiro de cada aula, com perguntas para a conversa depois da atividade.</li>
              <li>Formação curta antes de começar. Não é preciso saber programar.</li>
            </ul>
          </div>
          <div className="card">
            <span className="icon-square sq-green">
              <IconMonitor />
            </span>
            <h3>O que a escola precisa</h3>
            <ul className="ticks">
              <li>Computadores, Chromebooks ou tablets com navegador atualizado.</li>
              <li>Internet no laboratório. Nada para instalar.</li>
              <li>Uma ou duas aulas para o primeiro curso: são seis fases de uns 5 minutos.</li>
              <li>Dados dos alunos guardados no Brasil, seguindo a LGPD.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="navy-band" id="contact">
        <div className="wrap split">
          <div>
            <p className="overline" style={{ color: 'var(--white)' }}>
              Vamos conversar
            </p>
            <h2 style={{ marginTop: 12 }}>Leve a CuriosIA para a sua escola</h2>
            <p>Conte o nome da escola, a cidade e quais anos você quer atender. Respondemos em até dois dias úteis.</p>
          </div>
          <div>
            <a className="btn btn-white btn-big" href={`mailto:${CONTACT_EMAIL}?subject=CuriosIA%20na%20minha%20escola`}>
              Escrever para {CONTACT_EMAIL} <IconChevron />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
