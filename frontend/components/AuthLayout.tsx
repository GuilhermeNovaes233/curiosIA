import { Logo } from './Logo';
import { Lume } from './Lume';

/** Sign-in pages: the form on the left, a short pitch on the right. Students see Lume; adults don't. */
export function AuthLayout({ variant, title, pitch, children }: { variant: 'adult' | 'student'; title: string; pitch: string; children: React.ReactNode }) {
  const student = variant === 'student';
  return (
    <div className={`auth${student ? ' auth-student' : ''}`}>
      <main className="auth-main" id="content">
        <Logo mascot={student} />
        <div>
          <div className="auth-card">{children}</div>
        </div>
      </main>
      <aside className="auth-side">
        {student && <Lume pose="principal" size={240} />}
        <h2>{title}</h2>
        <p>{pitch}</p>
      </aside>
    </div>
  );
}
