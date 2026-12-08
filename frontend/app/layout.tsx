import type { Metadata, Viewport } from 'next';
// Typefaces bundled from npm: no request to Google, at build time or in the browser.
// Space Grotesk + Figtree for the site and the adult portals; Nunito, the lessons' typeface, for the student area.
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource-variable/nunito/wght.css';
import './globals.css';

// User-facing text is in Portuguese: the audience is Brazilian families and schools.
export const metadata: Metadata = {
  title: { default: 'CuriosIA: inteligência artificial para crianças e adolescentes', template: '%s · CuriosIA' },
  description: 'Seu filho já usa IA. Ele também deveria entendê-la. Aulas interativas para quem tem de 8 a 17 anos.',
};

export const viewport: Viewport = { themeColor: '#4b3fd3' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
