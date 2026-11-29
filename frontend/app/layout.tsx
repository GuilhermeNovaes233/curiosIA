import type { Metadata } from 'next';
import './globals.css';

// User-facing text is in Portuguese: the audience is Brazilian families and schools.
export const metadata: Metadata = {
  title: 'CuriosIA: inteligência artificial para crianças e adolescentes',
  description: 'Seu filho não vai só usar IA. Vai entender como ela pensa.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
