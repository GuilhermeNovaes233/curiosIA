import Link from 'next/link';
import { LumeHead } from './Lume';

/**
 * Wordmark: "Curios" and "IA" in a box. `tone="dark"` on dark backgrounds.
 * Only the student area shows Lume's head next to it.
 */
export function Logo({ href = '/', tone = 'light', mascot = false }: { href?: string; tone?: 'light' | 'dark'; mascot?: boolean }) {
  return (
    <Link href={href} className={`logo${tone === 'dark' ? ' logo-dark' : ''}`} aria-label="CuriosIA, página inicial">
      {mascot && <LumeHead size={44} />}
      <span>
        Curios<b>IA</b>
      </span>
    </Link>
  );
}
