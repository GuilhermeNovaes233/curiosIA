import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** @type {import('next').NextConfig} */
const config = {
  // servidor Node enxuto só no build da imagem Docker (o Dockerfile define NEXT_STANDALONE=true).
  // No Windows, o modo standalone falha sem permissão para criar symlinks.
  output: process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  // monorepo: rastrear dependências a partir da raiz
  outputFileTracingRoot: raiz,
  transpilePackages: ['@curiosia/contratos'],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};

export default config;
