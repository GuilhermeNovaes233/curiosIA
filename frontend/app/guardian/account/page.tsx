import Link from 'next/link';
import { MAX_CHILDREN_PER_GUARDIAN } from '@curiosia/contracts';
import { PageHead } from '@/components/PortalShell';
import { requireRole } from '@/lib/session';
import { listChildren } from '@/lib/data';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata = { title: 'Minha conta' };

export default async function AccountPage() {
  const session = await requireRole('guardian', '/login');
  const children = await listChildren(session);
  const mail = (subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

  return (
    <>
      <PageHead title="Minha conta" />
      <div className="grid-2">
        <section className="panel stack">
          <h2>Seus dados</h2>
          <dl className="form-grid" style={{ margin: 0, gap: 10 }}>
            <div>
              <dt className="muted">Nome</dt>
              <dd style={{ margin: 0, fontWeight: 900 }}>{session.name}</dd>
            </div>
            <div>
              <dt className="muted">E-mail</dt>
              <dd style={{ margin: 0, fontWeight: 900 }}>{session.email ?? session.username}</dd>
            </div>
          </dl>
          <Link href="/forgot-password">Trocar minha senha</Link>
        </section>
        <section className="panel stack">
          <h2>Plano</h2>
          <p>
            <strong>Família</strong> · {children.length} de {MAX_CHILDREN_PER_GUARDIAN} filhos
          </p>
          <p className="muted">Para mudar de plano ou ver as cobranças, fale com a CuriosIA.</p>
          <a className="btn btn-light btn-small" style={{ justifySelf: 'start' }} href={mail('Meu plano')}>
            Falar sobre o meu plano
          </a>
        </section>
      </div>
      <section className="panel stack">
        <h2>Privacidade</h2>
        <p className="muted">
          Você pode pedir a qualquer momento uma cópia dos dados dos seus filhos ou que eles sejam apagados. Respondemos em até 15
          dias, como manda a LGPD.
        </p>
        <div className="row">
          <a className="btn btn-light btn-small" href={mail('Cópia dos dados')}>
            Pedir uma cópia dos dados
          </a>
          <a className="btn btn-light btn-small" href={mail('Apagar dados')}>
            Pedir para apagar os dados
          </a>
        </div>
      </section>
    </>
  );
}
