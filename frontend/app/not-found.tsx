import Link from 'next/link';
import { Logo } from '@/components/Logo';

export default function NotFound() {
  return (
    <main className="lost">
      <div>
        <Logo />
        <h1>Essa página não existe</h1>
        <p className="muted">Procuramos em todo canto e não achamos. Confira o endereço ou volte para o começo.</p>
        <Link href="/" className="btn">
          Voltar para o início
        </Link>
      </div>
    </main>
  );
}
