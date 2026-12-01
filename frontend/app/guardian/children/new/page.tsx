import Link from 'next/link';
import { MAX_CHILDREN_PER_GUARDIAN } from '@curiosia/contracts';
import { PageHead } from '@/components/PortalShell';
import { requireRole } from '@/lib/session';
import { listChildren } from '@/lib/data';
import { CONTACT_EMAIL } from '@/lib/site';
import { NewChildForm } from './NewChildForm';

export const metadata = { title: 'Adicionar filho' };

export default async function NewChildPage() {
  const session = await requireRole('guardian', '/login');
  const children = await listChildren(session);
  const full = children.length >= MAX_CHILDREN_PER_GUARDIAN;

  return (
    <>
      <PageHead
        crumb={<Link href="/guardian">Meus filhos</Link>}
        title="Adicionar filho"
        subtitle="Leva um minuto. Seu filho não precisa de e-mail nem de celular."
      />
      <div className="panel" style={{ maxWidth: 720 }}>
        {full ? (
          <div className="stack">
            <p>
              Sua conta já tem {MAX_CHILDREN_PER_GUARDIAN} filhos, o máximo do plano família. Para incluir mais alguém,{' '}
              <a href={`mailto:${CONTACT_EMAIL}?subject=Mais%20filhos%20no%20plano`}>fale com a CuriosIA</a>.
            </p>
            <Link href="/guardian" className="btn btn-light btn-small" style={{ justifySelf: 'start' }}>
              Voltar para meus filhos
            </Link>
          </div>
        ) : (
          <NewChildForm />
        )}
      </div>
    </>
  );
}
