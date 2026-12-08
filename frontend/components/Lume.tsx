import { asset } from '@/lib/asset';

export type LumePose = 'principal' | 'pesquisando' | 'analisando' | 'entendi' | 'amiga';

// width / height of each drawing, so the image keeps its space while it loads
const RATIO: Record<LumePose, number> = { principal: 0.69, pesquisando: 0.74, analisando: 0.68, entendi: 0.73, amiga: 0.86 };

/**
 * Lume, the robot who learns with the student. She only appears inside the courses
 * and the student area; the site and the adult portals have no mascot.
 */
export function Lume({ pose = 'principal', size = 160, className }: { pose?: LumePose; size?: number; className?: string }) {
  return (
    <img
      src={asset(`/characters/lume-${pose}.webp`)}
      alt=""
      width={Math.round(size * RATIO[pose])}
      height={size}
      className={className}
      style={{ width: 'auto', height: size }}
    />
  );
}

/** Lume's head in a disc: avatar for the student bar and the lesson player. */
export function LumeHead({ size = 44 }: { size?: number }) {
  return (
    <span className="lume-head" style={{ width: size, height: size }} aria-hidden="true">
      <img src={asset('/characters/lume-cabeca.webp')} alt="" width={size} height={size} />
    </span>
  );
}
