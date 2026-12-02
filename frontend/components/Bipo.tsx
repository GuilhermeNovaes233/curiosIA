// Bipo, the CuriosIA robot. Original drawing, in brand colors.
// Big head, glossy eyes on a dark visor, an antenna that lights up with an idea
// and a discovery notebook in the pocket: a learning companion, not a teacher.

export type BipoMood = 'happy' | 'curious' | 'thinking' | 'wow' | 'celebrating' | 'confused' | 'sad';

const PURPLE = '#5B3FD6';
const PURPLE_SHADE = '#4630B0';
const PURPLE_LIGHT = '#7B63F0';
const INK = '#24204A';
const LILAC = '#F4F1FF';
const LILAC_LINE = '#CFC6FF';
const ORANGE = '#FF8A3D';
const YELLOW = '#FFC93D';

interface Eye {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface Iris {
  dx: number;
  dy: number;
  rx: number;
  ry: number;
  prx: number;
  pry: number;
}

interface Pose {
  path: string;
  hand: [number, number];
}

const ARMS: Record<string, Pose> = {
  eureka: { path: 'M112 210 Q84 192 82 158', hand: [82, 152] },
  downLeft: { path: 'M112 212 Q94 232 92 256', hand: [92, 260] },
  upLeft: { path: 'M112 208 Q86 186 80 150', hand: [80, 146] },
  wave: { path: 'M188 214 Q216 222 230 202', hand: [234, 196] },
  downRight: { path: 'M188 214 Q206 234 208 258', hand: [208, 262] },
  upRight: { path: 'M188 208 Q214 186 220 150', hand: [220, 146] },
  chin: { path: 'M188 214 Q214 208 190 192', hand: [186, 190] },
  scratch: { path: 'M188 210 Q240 192 230 142', hand: [228, 136] },
  point: { path: 'M188 214 Q218 222 242 212', hand: [246, 210] },
};

interface Look {
  left: Eye;
  right: Eye;
  iris: Iris;
  closed?: boolean; // happy arcs instead of eyes
  lids?: boolean; // droopy lids (sad)
  brows: [number, number, number, number]; // left dy, left angle, right dy, right angle
  mouth: { d: string; filled: boolean };
  arms: [string, string];
  tilt: number;
  glow: string;
  rays: boolean;
  step: boolean;
  extra?: 'spark' | 'question' | 'dots' | 'sweat' | 'confetti';
}

const EYE = (cx: number, rx = 18, ry = 22): Eye => ({ cx, cy: 120, rx, ry });
const IRIS = (dx: number, dy: number): Iris => ({ dx, dy, rx: 12, ry: 15, prx: 7, pry: 9 });

const LOOKS: Record<BipoMood, Look> = {
  happy: {
    left: EYE(128), right: EYE(172), iris: IRIS(4, 3), brows: [0, -10, 0, 8],
    mouth: { d: 'M139 146 Q150 160 162 146Z', filled: true },
    arms: ['eureka', 'wave'], tilt: -7, glow: YELLOW, rays: true, step: true, extra: 'spark',
  },
  curious: {
    left: EYE(128, 20, 24), right: EYE(172, 20, 24), iris: IRIS(7, 0), brows: [-4, -14, 2, 4],
    mouth: { d: 'M143 150 Q151 155 159 149', filled: false },
    arms: ['downLeft', 'point'], tilt: -14, glow: YELLOW, rays: true, step: true,
  },
  thinking: {
    left: EYE(128), right: EYE(172), iris: IRIS(5, -8), brows: [2, 0, -2, -6],
    mouth: { d: 'M140 152 L160 148', filled: false },
    arms: ['downLeft', 'chin'], tilt: 4, glow: LILAC_LINE, rays: false, step: false, extra: 'dots',
  },
  wow: {
    left: EYE(128, 20, 24), right: EYE(172, 20, 24), iris: { dx: 0, dy: 0, rx: 8, ry: 10, prx: 4, pry: 5 }, brows: [-8, -6, -8, 6],
    mouth: { d: 'M142 152 Q142 142 150 142 Q158 142 158 152 Q158 162 150 162 Q142 162 142 152Z', filled: true },
    arms: ['upLeft', 'upRight'], tilt: 0, glow: YELLOW, rays: true, step: true, extra: 'spark',
  },
  celebrating: {
    left: EYE(128), right: EYE(172), iris: IRIS(0, 0), closed: true, brows: [-6, -10, -6, 10],
    mouth: { d: 'M134 142 Q150 168 166 142Z', filled: true },
    arms: ['upLeft', 'upRight'], tilt: -7, glow: YELLOW, rays: true, step: true, extra: 'confetti',
  },
  confused: {
    left: EYE(128, 18, 15), right: EYE(172, 20, 24), iris: IRIS(2, 2), brows: [4, 10, -6, 6],
    mouth: { d: 'M136 150 Q143 144 150 150 Q157 156 164 150', filled: false },
    arms: ['downLeft', 'scratch'], tilt: 8, glow: LILAC_LINE, rays: false, step: false, extra: 'question',
  },
  sad: {
    left: EYE(128), right: EYE(172), iris: IRIS(0, 7), lids: true, brows: [2, 12, 2, -12],
    mouth: { d: 'M140 154 Q150 147 160 154', filled: false },
    arms: ['downLeft', 'downRight'], tilt: 5, glow: '#BDB7DA', rays: false, step: false, extra: 'sweat',
  },
};

function EyeShape({ eye, iris }: { eye: Eye; iris: Iris }) {
  const ix = eye.cx + iris.dx;
  const iy = eye.cy + iris.dy;
  return (
    <>
      <ellipse cx={eye.cx} cy={eye.cy} rx={eye.rx} ry={eye.ry} fill={LILAC} />
      <ellipse cx={ix} cy={iy} rx={iris.rx} ry={iris.ry} fill={PURPLE_LIGHT} />
      <ellipse cx={ix} cy={iy + 2} rx={iris.prx} ry={iris.pry} fill={INK} />
      <circle cx={ix + 5} cy={iy - 10} r="5" fill="#fff" />
      <circle cx={ix - 5} cy={iy + 8} r="2.2" fill="#fff" />
    </>
  );
}

const SPARK = 'M0 -16 C1 -5 3 -3 13 -1.5 C3 0 1 2 0 13 C-1 2 -3 0 -13 -1.5 C-3 -3 -1 -5 0 -16Z';

export function Bipo({ size = 120, mood = 'happy', bob = false, title }: { size?: number; mood?: BipoMood; bob?: boolean; title?: string }) {
  const look = LOOKS[mood] ?? LOOKS.happy;
  const left = ARMS[look.arms[0]];
  const right = ARMS[look.arms[1]];
  const stroke = (width: number) => ({ strokeWidth: width, strokeLinecap: 'round' as const, fill: 'none' });
  const [ldy, la, rdy, ra] = look.brows;
  return (
    <svg
      width={size}
      height={size}
      viewBox="-30 -24 360 360"
      className={bob ? 'bipo-bob' : undefined}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {look.extra === 'confetti' && (
        <g>
          <rect x="20" y="70" width="11" height="11" rx="2" fill={ORANGE} transform="rotate(20 25 75)" />
          <rect x="262" y="96" width="11" height="11" rx="2" fill="#14A35A" transform="rotate(-15 267 101)" />
          <circle cx="28" cy="196" r="6" fill={YELLOW} />
          <circle cx="276" cy="196" r="6" fill={ORANGE} />
          <rect x="56" y="10" width="10" height="10" rx="2" fill="#14A35A" transform="rotate(35 61 15)" />
          <circle cx="236" cy="20" r="6" fill={PURPLE} />
        </g>
      )}
      {/* shadow and legs */}
      <ellipse cx="150" cy="322" rx="78" ry="11" fill="#E6E1FA" />
      <path d="M130 262 L124 304" stroke={PURPLE_SHADE} {...stroke(20)} />
      <ellipse cx="120" cy="310" rx="19" ry="10" fill={ORANGE} />
      {look.step ? (
        <>
          <path d="M170 262 Q180 284 196 290" stroke={PURPLE_SHADE} {...stroke(20)} />
          <ellipse cx="203" cy="291" rx="18" ry="10" fill={ORANGE} transform="rotate(-22 203 291)" />
        </>
      ) : (
        <>
          <path d="M170 262 L176 304" stroke={PURPLE_SHADE} {...stroke(20)} />
          <ellipse cx="180" cy="310" rx="18" ry="10" fill={ORANGE} />
        </>
      )}
      {/* body with the discovery notebook in the pocket */}
      <path d="M108 214 Q104 268 150 274 Q196 268 192 214 Q190 188 150 186 Q110 188 108 214Z" fill={PURPLE} />
      <path d="M172 190 Q194 198 192 222 Q190 260 160 272 Q182 250 178 220 Q176 200 172 190Z" fill={PURPLE_SHADE} />
      <ellipse cx="146" cy="232" rx="28" ry="26" fill={LILAC} />
      <rect x="133" y="214" width="20" height="26" rx="3" fill={YELLOW} transform="rotate(-10 143 227)" />
      <line x1="156" y1="212" x2="160" y2="236" stroke={ORANGE} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M126 236 H166 V252 Q166 260 158 260 H134 Q126 260 126 252Z" fill={LILAC_LINE} />
      <circle cx="172" cy="210" r="8" fill={ORANGE} />
      <rect x="140" y="176" width="20" height="14" fill="#3A2A9A" />
      {/* left arm */}
      <path d={left.path} stroke={PURPLE} {...stroke(14)} />
      <circle cx={left.hand[0]} cy={left.hand[1]} r="12" fill={ORANGE} />
      {look.arms[0] === 'eureka' && <path d={SPARK} transform="translate(80 113)" fill={YELLOW} />}
      {/* head */}
      <g transform={`rotate(${look.tilt} 150 120)`}>
        <circle cx="230" cy="122" r="17" fill="#E06F22" />
        <circle cx="70" cy="122" r="17" fill={ORANGE} />
        <circle cx="70" cy="122" r="7" fill={YELLOW} />
        <path d="M150 54 Q136 38 152 30 Q168 22 158 10" stroke={INK} {...stroke(4.5)} />
        {look.rays && (
          <path d="M158 -14 L158 -22 M140 -6 L133 -12 M176 -6 L183 -12 M136 8 L128 8 M180 8 L188 8" stroke={ORANGE} {...stroke(3.5)} />
        )}
        <circle cx="158" cy="6" r="11" fill={look.glow} stroke={INK} strokeWidth="3" />
        <circle cx="154" cy="2" r="3" fill="#fff" />
        <rect x="72" y="52" width="156" height="136" rx="58" fill={PURPLE} />
        <path d="M198 58 Q228 78 228 122 Q228 172 192 186 Q214 158 214 122 Q214 82 198 58Z" fill={PURPLE_SHADE} />
        <ellipse cx="108" cy="74" rx="20" ry="8" fill="#fff" opacity="0.28" transform="rotate(-24 108 74)" />
        <rect x="90" y="76" width="120" height="90" rx="42" fill={INK} />
        {look.closed ? (
          <path d="M110 124 Q128 102 146 124 M154 124 Q172 102 190 124" stroke={LILAC} {...stroke(7)} />
        ) : (
          <>
            <EyeShape eye={look.left} iris={look.iris} />
            <EyeShape eye={look.right} iris={look.iris} />
            {look.lids && <path d="M106 94 H150 V112 Q128 102 106 112Z M150 94 H194 V112 Q172 102 150 112Z" fill={INK} />}
          </>
        )}
        <rect x="111" y="88" width="28" height="7" rx="3.5" fill={YELLOW} transform={`translate(0 ${ldy}) rotate(${la} 125 91)`} />
        <rect x="161" y="88" width="28" height="7" rx="3.5" fill={YELLOW} transform={`translate(0 ${rdy}) rotate(${ra} 175 91)`} />
        {look.mouth.filled ? (
          <path d={look.mouth.d} fill={YELLOW} />
        ) : (
          <path d={look.mouth.d} stroke={YELLOW} {...stroke(4)} />
        )}
        <rect x="104" y="144" width="14" height="6" rx="3" fill={ORANGE} opacity="0.8" />
        <rect x="182" y="144" width="14" height="6" rx="3" fill={ORANGE} opacity="0.8" />
      </g>
      {/* right arm */}
      <path d={right.path} stroke={PURPLE} {...stroke(14)} />
      <circle cx={right.hand[0]} cy={right.hand[1]} r="12" fill={ORANGE} />
      {look.extra === 'spark' && <path d={SPARK} transform="translate(262 128) scale(0.6)" fill={YELLOW} />}
      {look.extra === 'question' && (
        <text x="240" y="70" fontSize="48" fontWeight="900" fill={ORANGE} fontFamily="inherit">
          ?
        </text>
      )}
      {look.extra === 'dots' && (
        <g fill={PURPLE_LIGHT}>
          <circle cx="236" cy="58" r="5" />
          <circle cx="252" cy="40" r="6.5" />
          <circle cx="270" cy="18" r="8.5" />
        </g>
      )}
      {look.extra === 'sweat' && <path d="M84 60 Q94 76 84 84 Q74 76 84 60Z" fill="#8FD3FF" stroke={INK} strokeWidth="2.5" />}
    </svg>
  );
}

/** The brand symbol: Bipo's head. Simplifies itself at small sizes (logo, favicon). */
export function BipoMark({ size = 36, variant = 'color' }: { size?: number; variant?: 'color' | 'light' }) {
  const detail = size >= 40;
  const head = variant === 'light' ? PURPLE_LIGHT : PURPLE;
  const shade = variant === 'light' ? PURPLE : PURPLE_SHADE;
  const stem = variant === 'light' ? '#fff' : INK;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      <circle cx="13" cy="72" r="9" fill={ORANGE} />
      <circle cx="107" cy="72" r="9" fill={ORANGE} />
      <path d="M60 30 Q51 22 61 17 Q71 12 65 8" stroke={stem} strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="65" cy="7" r="6" fill={YELLOW} />
      <rect x="13" y="28" width="94" height="86" rx="36" fill={head} />
      <path d="M90 32 Q107 46 107 71 Q107 102 86 112 Q99 94 99 71 Q99 47 90 32Z" fill={shade} />
      <rect x="23" y="42" width="74" height="58" rx="27" fill={INK} />
      <ellipse cx="46" cy="71" rx="11.5" ry="14" fill={LILAC} />
      <ellipse cx="74" cy="71" rx="11.5" ry="14" fill={LILAC} />
      <ellipse cx="48.5" cy="73" rx="7.5" ry="9.5" fill={PURPLE_LIGHT} />
      <ellipse cx="76.5" cy="73" rx="7.5" ry="9.5" fill={PURPLE_LIGHT} />
      {detail && (
        <>
          <ellipse cx="49" cy="74" rx="4.2" ry="5.5" fill={INK} />
          <ellipse cx="77" cy="74" rx="4.2" ry="5.5" fill={INK} />
          <rect x="35" y="50" width="18" height="4.5" rx="2.2" fill={YELLOW} transform="rotate(-10 44 52)" />
          <rect x="67" y="50" width="18" height="4.5" rx="2.2" fill={YELLOW} transform="rotate(8 76 52)" />
          <path d="M53 88 Q60 97 67 88Z" fill={YELLOW} />
        </>
      )}
      <circle cx="52" cy="67" r="3.2" fill="#fff" />
      <circle cx="80" cy="67" r="3.2" fill="#fff" />
    </svg>
  );
}
