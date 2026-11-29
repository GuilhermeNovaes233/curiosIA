import { Logo } from './Logo';
import { Bipo } from './Bipo';

export function AuthLayout({ variant, title, pitch, children }: { variant: 'adult' | 'student'; title: string; pitch: string; children: React.ReactNode }) {
  return (
    <div className={`auth${variant === 'student' ? ' auth-student' : ''}`}>
      <aside className="auth-side">
        <Logo mascot={false} />
        <div className="auth-pitch">
          <Bipo size={160} mood={variant === 'student' ? 'wow' : 'happy'} bob />
          <h2 style={{ marginTop: 24 }}>{title}</h2>
          <p>{pitch}</p>
        </div>
        <span className="auth-pitch" aria-hidden="true" />
      </aside>
      <main className="auth-main" id="content">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}
