import Link from 'next/link';
import { Bipo } from './Bipo';

export function Logo({ href = '/', mascot = true }: { href?: string; mascot?: boolean }) {
  return (
    <Link href={href} className="logo" aria-label="CuriosIA, página inicial">
      {mascot && <Bipo size={36} />}
      <span>
        Curios<b>IA</b>
      </span>
    </Link>
  );
}
