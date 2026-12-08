// Simple line icons (24px grid, currentColor).
type P = { size?: number };
const base = (size = 20) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IconHome = ({ size }: P) => (
  <svg {...base(size)}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
);
export const IconUsers = ({ size }: P) => (
  <svg {...base(size)}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M16.5 14.6c2.4.2 4.2 1.9 5 4.9" /></svg>
);
export const IconBook = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5" /><path d="M9 8h6" /></svg>
);
export const IconSchool = ({ size }: P) => (
  <svg {...base(size)}><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5" /></svg>
);
export const IconUser = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6" /></svg>
);
export const IconPlus = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconStar = ({ size = 24 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="#24204A" /></svg>
);
export const IconLock = ({ size }: P) => (
  <svg {...base(size)}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
export const IconChart = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const IconMenu = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const IconCheck = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const IconExit = ({ size }: P) => (
  <svg {...base(size)}><path d="M14 4H6v16h8" /><path d="M11 12h10M17 8l4 4-4 4" /></svg>
);
export const IconSound = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5q2.5 3.5 0 7" /><path d="M19 6q4 6 0 12" /></svg>
);
export const IconChevron = ({ size = 16 }: P) => (
  <svg {...base(size)} strokeWidth={3}><path d="M9 6l6 6-6 6" /></svg>
);
export const IconShield = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 3l7.5 3v5.5c0 6-7.5 9.5-7.5 9.5s-7.5-3.5-7.5-9.5V6z" /><path d="M9 12l2.2 2.2L15.5 10" /></svg>
);
export const IconClock = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const IconLeaf = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 19C4 7 19 5 19 5c0 14-13 14-13 14z" /><path d="M5 19c5-7 10-10 10-10" /></svg>
);
export const IconMonitor = ({ size }: P) => (
  <svg {...base(size)}><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M9 20h6M12 16.5V20" /></svg>
);
