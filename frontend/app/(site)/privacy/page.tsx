import type { Metadata } from 'next';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacidade e LGPD' };

// Plain-language summary. Have the final text reviewed by a lawyer before launch.
export default function PrivacyPage() {
  return (
    <>
    <section className="hero hero-small">
      <div className="wrap">
        <p className="overline" style={{ color: 'var(--white)' }}>
          Privacidade e LGPD
        </p>
        <h1 style={{ marginTop: 12 }}>Guardamos o mínimo, e só para as aulas funcionarem.</h1>
      </div>
    </section>
    <section className="section" style={{ paddingTop: 56 }}>
      <div className="wrap prose">
        <p>
          A CuriosIA é feita para crianças e adolescentes. Por isso tratamos os dados deles com o cuidado que a Lei Geral de
          Proteção de Dados exige no artigo 14: sempre no melhor interesse da criança e com o consentimento de um responsável.
        </p>

        <h2>Quem cria a conta do aluno</h2>
        <p>
          Nenhum aluno se cadastra sozinho. A conta é criada por um responsável, no painel da família, ou pelo professor de uma
          escola parceira, que já tem a autorização das famílias.
        </p>

        <h2>Quais dados guardamos</h2>
        <ul>
          <li>Do aluno: nome, ano de nascimento, nome de usuário e o progresso nas aulas. Nada de e-mail, telefone, foto ou localização.</li>
          <li>Do responsável e do professor: nome e e-mail, para entrar e receber avisos.</li>
          <li>Da escola: nome, cidade e um contato da coordenação.</li>
        </ul>

        <h2>O que não fazemos</h2>
        <ul>
          <li>Não mostramos anúncios e não vendemos nem compartilhamos dados para publicidade.</li>
          <li>Não há chat, comentários nem perfis públicos.</li>
          <li>Não usamos os dados dos alunos para treinar modelos de inteligência artificial.</li>
        </ul>

        <h2>Onde os dados ficam</h2>
        <p>Em servidores da AWS em São Paulo, com criptografia e acesso restrito.</p>

        <h2>Seus direitos</h2>
        <p>
          O responsável pode pedir a qualquer momento para ver, corrigir ou apagar os dados do aluno. Escreva para{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
    </section>
    </>
  );
}
