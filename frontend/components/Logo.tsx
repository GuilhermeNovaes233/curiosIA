import Link from 'next/link';
import { BipoMark } from './Bipo';

/** Wordmark: "Curios" + "IA" in orange, with the spark of curiosity over the I. */
export function Logo({ href = '/', mascot = true }: { href?: string; mascot?: boolean }) {
  return (
    <Link href={href} className="logo" aria-label="CuriosIA, página inicial">
      {mascot && <BipoMark size={38} />}
      <span>
        Curios
        <b>
          IA
          <svg className="logo-spark" viewBox="0 0 24 24" aria-hidden>
            <path d="M12 0 C13.2 7 15 10.8 24 12 C15 13.2 13.2 17 12 24 C10.8 17 9 13.2 0 12 C9 10.8 10.8 7 12 0Z" />
          </svg>
        </b>
      </span>
    </Link>
  );
}
