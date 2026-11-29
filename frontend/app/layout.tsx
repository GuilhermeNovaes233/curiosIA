import type { Metadata } from 'next';
import './globais.css';

export const metadata: Metadata = {
  title: 'CuriosIA: inteligência artificial para crianças e adolescentes',
  description: 'Seu filho não vai só usar IA. Vai entender como ela pensa.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
