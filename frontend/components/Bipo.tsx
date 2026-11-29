// Bipo, the CuriosIA robot. Original drawing, in brand colors.

export type BipoMood = 'happy' | 'thinking' | 'wow' | 'sad';

export function Bipo({ size = 120, mood = 'happy', bob = false, title }: { size?: number; mood?: BipoMood; bob?: boolean; title?: string }) {
  const eyeY = mood === 'thinking' ? 58 : 62;
  const eyeDx = mood === 'thinking' ? 3 : 0;
  const eyeR = mood === 'wow' ? 8 : 6.5;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      className={bob ? 'bipo-bob' : undefined}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* antenna */}
      <line x1="80" y1="30" x2="80" y2="14" stroke="#3E26A8" strokeWidth="5" strokeLinecap="round" />
      <circle cx="80" cy="12" r="8" fill="#FFC93D" stroke="#E0A91F" strokeWidth="3" />
      {/* ears */}
      <rect x="18" y="52" width="16" height="30" rx="7" fill="#3E26A8" />
      <rect x="126" y="52" width="16" height="30" rx="7" fill="#3E26A8" />
      {/* head */}
      <rect x="28" y="28" width="104" height="80" rx="30" fill="#5B3FD6" />
      <rect x="40" y="40" width="80" height="56" rx="22" fill="#F4F1FF" />
      {/* eyes */}
      <ellipse cx={62 + eyeDx} cy={eyeY} rx={eyeR} ry={eyeR + 1.5} fill="#24204A" />
      <ellipse cx={98 + eyeDx} cy={eyeY} rx={eyeR} ry={eyeR + 1.5} fill="#24204A" />
      <circle cx={64.5 + eyeDx} cy={eyeY - 3} r="2.2" fill="#fff" />
      <circle cx={100.5 + eyeDx} cy={eyeY - 3} r="2.2" fill="#fff" />
      {/* cheeks */}
      <circle cx="50" cy="78" r="5" fill="#FF8A3D" opacity="0.55" />
      <circle cx="110" cy="78" r="5" fill="#FF8A3D" opacity="0.55" />
      {/* mouth */}
      {mood === 'happy' && <path d="M68 78 Q80 89 92 78" fill="none" stroke="#24204A" strokeWidth="4.5" strokeLinecap="round" />}
      {mood === 'thinking' && <path d="M70 82 L88 79" fill="none" stroke="#24204A" strokeWidth="4.5" strokeLinecap="round" />}
      {mood === 'wow' && <ellipse cx="80" cy="82" rx="6" ry="7" fill="#24204A" />}
      {mood === 'sad' && <path d="M68 85 Q80 76 92 85" fill="none" stroke="#24204A" strokeWidth="4.5" strokeLinecap="round" />}
      {/* body */}
      <rect x="52" y="112" width="56" height="36" rx="14" fill="#5B3FD6" />
      <circle cx="80" cy="130" r="8" fill="#FFC93D" />
      <rect x="66" y="104" width="28" height="10" rx="5" fill="#3E26A8" />
      {mood === 'thinking' && (
        <text x="136" y="34" fontSize="30" fontWeight="900" fill="#FF8A3D" fontFamily="inherit">
          ?
        </text>
      )}
    </svg>
  );
}
