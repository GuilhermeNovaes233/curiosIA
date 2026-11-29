import type { Metadata } from 'next';
import { Bipo } from '@/components/Bipo';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = { title: 'Para escolas' };

export default function SchoolsPage() {
  return (
    <>
      <section className="section band" style={{ paddingBlock: 64 }}>
        <div className="wrap split">
          <div className="stack">
            <h1>Uma aula de IA que a turma pede para repetir</h1>
            <p style={{ fontSize: '1.2rem', color: '#d9d1ff', maxWidth: '40ch' }}>
              A CuriosIA leva inteligência artificial para o laboratório de informática com aulas prontas, interativas e
              curtas. O professor acompanha cada aluno pelo painel.
            </p>
            <div className="row">
              <a href="#contact" className="btn btn-orange btn-big">
                Quero levar para minha escola
              </a>
            </div>
          </div>
          <div style={{ justifySelf: 'center' }}>
            <Bipo size={220} mood="happy" bob />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Como funciona o piloto</h2>
            <p>Estamos começando com poucas escolas em São Paulo, de perto, para ajustar tudo com quem está na sala de aula.</p>
          </div>
          <ol className="steps">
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

      <section className="section" style={{ background: 'var(--white)' }}>
        <div className="wrap split" style={{ alignItems: 'start' }}>
          <div className="stack">
            <h2>O que o professor recebe</h2>
            <ul className="ticks">
              <li>Painel da turma: quem começou, quem travou, quem já terminou cada aula.</li>
              <li>Logins dos alunos criados pelo próprio professor, com senha provisória para imprimir.</li>
              <li>Roteiro de cada aula, com perguntas para a conversa depois da atividade.</li>
              <li>Formação curta antes de começar. Não é preciso saber programar.</li>
            </ul>
          </div>
          <div className="stack">
            <h2>O que a escola precisa</h2>
            <ul className="ticks">
              <li>Computadores, Chromebooks ou tablets com navegador atualizado.</li>
              <li>Internet no laboratório. Nada para instalar.</li>
              <li>Uma aula por semana, de 15 a 25 minutos de atividade.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section band-yellow" id="contact">
        <div className="wrap split">
          <div className="stack">
            <h2>Vamos conversar</h2>
            <p style={{ fontSize: '1.1rem', maxWidth: '44ch' }}>
              Conte o nome da escola, a cidade e quais anos você quer atender. Respondemos em até dois dias úteis.
            </p>
          </div>
          <div className="stack">
            <a className="btn btn-big" href={`mailto:${CONTACT_EMAIL}?subject=CuriosIA%20na%20minha%20escola`}>
              Escrever para {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
