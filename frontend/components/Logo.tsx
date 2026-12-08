import Link from 'next/link';

/** Wordmark: "Curios" and "IA" in a box. `tone="dark"` on dark backgrounds. */
export function Logo({ href = '/', tone = 'light' }: { href?: string; tone?: 'light' | 'dark' }) {
  return (
    <Link href={href} className={`logo${tone === 'dark' ? ' logo-dark' : ''}`} aria-label="CuriosIA, página inicial">
      Curios<b>IA</b>
    </Link>
  );
}
