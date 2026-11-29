import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** @type {import('next').NextConfig} */
const config = {
  // Lean Node server only when building the Docker image (the Dockerfile sets NEXT_STANDALONE=true).
  // On Windows, standalone mode fails without permission to create symlinks.
  output: process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  // monorepo: trace dependencies from the repository root
  outputFileTracingRoot: root,
  transpilePackages: ['@curiosia/contracts'],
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
