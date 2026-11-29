import Link from 'next/link';
import { Bipo } from '@/components/Bipo';

export default function NotFound() {
  return (
    <main className="lost">
      <div>
        <Bipo size={140} mood="thinking" />
        <h1>Essa página não existe</h1>
        <p className="muted">O Bipo procurou em todo canto e não achou. Confira o endereço ou volte para o começo.</p>
        <Link href="/" className="btn">
          Voltar para o início
        </Link>
      </div>
    </main>
  );
}
