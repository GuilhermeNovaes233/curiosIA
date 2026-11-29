import { PERFIS } from '@curiosia/contratos';

export default function Inicio() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <section style={{ maxWidth: 640, textAlign: 'center' }}>
        <h1 style={{ fontSize: 56, margin: 0, color: 'var(--roxo)', fontWeight: 900 }}>
          Curios<span style={{ color: 'var(--laranja)' }}>IA</span>
        </h1>
        <p style={{ fontSize: 22, fontWeight: 700 }}>
          Seu filho não vai só usar IA. Vai entender como ela pensa.
        </p>
        <p style={{ opacity: 0.7 }}>
          Plataforma em construção · {PERFIS.length} perfis de acesso preparados
        </p>
      </section>
    </main>
  );
}
