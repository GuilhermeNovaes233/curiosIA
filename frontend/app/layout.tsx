import type { Metadata, Viewport } from 'next';
// The same typeface as the lessons, bundled from npm: no request to Google, at build time or in the browser.
import '@fontsource-variable/nunito/wght.css';
import './globals.css';

// User-facing text is in Portuguese: the audience is Brazilian families and schools.
export const metadata: Metadata = {
  title: { default: 'CuriosIA: inteligência artificial para crianças e adolescentes', template: '%s · CuriosIA' },
  description: 'Seu filho não vai só usar IA. Vai entender como ela pensa. Aulas interativas para quem tem de 6 a 17 anos.',
};

export const viewport: Viewport = { themeColor: '#5b3fd6' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
