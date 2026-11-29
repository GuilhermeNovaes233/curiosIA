import Link from 'next/link';
import { PageHead } from '@/components/PortalShell';
import { NewChildForm } from './NewChildForm';

export const metadata = { title: 'Adicionar filho' };

export default function NewChildPage() {
  return (
    <>
      <PageHead
        crumb={<Link href="/guardian">Meus filhos</Link>}
        title="Adicionar filho"
        subtitle="Leva um minuto. Seu filho não precisa de e-mail nem de celular."
      />
      <div className="panel" style={{ maxWidth: 720 }}>
        <NewChildForm />
      </div>
    </>
  );
}
