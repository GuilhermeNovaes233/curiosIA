import type { Metadata } from 'next';
import Link from 'next/link';
import { PLANS } from '@/lib/site';

export const metadata: Metadata = { title: 'Planos' };

export default function PricingPage() {
  return (
    <>
    <section className="hero hero-small">
      <div className="wrap">
        <p className="overline" style={{ color: 'var(--white)' }}>
          Planos
        </p>
        <h1 style={{ marginTop: 12 }}>Um plano para a família inteira, ou um contrato para a escola.</h1>
        <p className="lede">Todos com os cursos completos. Sem anúncios.</p>
      </div>
    </section>
    <section className="section" style={{ paddingTop: 56 }}>
      <div className="wrap">
        <div className="plans">
          {PLANS.map((p) => (
            <article key={p.id} className={`plan${p.featured ? ' plan-featured' : ''}`}>
              <div className="row">
                <h2>{p.name}</h2>
                {p.featured && <span className="tag">Mais escolhido</span>}
              </div>
              <p className="price">
                {p.price} {p.period && <small>{p.period}</small>}
              </p>
              <p className="muted">{p.description}</p>
              <ul className="ticks">
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {p.cta.href.startsWith('/') ? (
                <Link href={p.cta.href} className={`btn btn-big${p.featured ? '' : ' btn-light'}`}>
                  {p.cta.label}
                </Link>
              ) : (
                <a href={p.cta.href} className={`btn btn-big${p.featured ? '' : ' btn-light'}`}>
                  {p.cta.label}
                </a>
              )}
            </article>
          ))}
        </div>

        <div className="split" style={{ marginTop: 96 }} id="faq">
          <h2>Perguntas frequentes</h2>
        <div className="faq">
          <details>
            <summary>A partir de que idade?</summary>
            <p>Os cursos indicam a faixa etária. O primeiro, Guardiões da Floresta, é para crianças de 8 a 10 anos.</p>
          </details>
          <details>
            <summary>Meu filho precisa de e-mail ou celular?</summary>
            <p>Não. Você cria um nome de usuário e uma senha para ele no painel do responsável.</p>
          </details>
          <details>
            <summary>Tem chat ou contato com outras pessoas?</summary>
            <p>Não. O aluno conversa só com os personagens do curso, dentro das aulas. Não há chat, comentários nem perfis públicos.</p>
          </details>
          <details>
            <summary>Quais dados vocês guardam?</summary>
            <p>
              O mínimo para as aulas funcionarem: nome, ano de nascimento e o progresso nos cursos. Veja a{' '}
              <Link href="/privacy">política de privacidade</Link>.
            </p>
          </details>
        </div>
        </div>
      </div>
    </section>
    </>
  );
}
