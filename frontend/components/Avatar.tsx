import type { AvatarColor } from '@curiosia/contracts';

export function Avatar({ name, color = 'purple', large = false }: { name: string; color?: AvatarColor; large?: boolean }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <span className={`avatar av-${color}${large ? ' avatar-lg' : ''}`} aria-hidden="true">
      {initials}
    </span>
  );
}

export function ProgressBar({ value, label, tone }: { value: number; label: string; tone?: 'orange' }) {
  return (
    <div className={`bar${tone ? ` bar-${tone}` : ''}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <i style={{ width: `${value}%` }} />
    </div>
  );
}
