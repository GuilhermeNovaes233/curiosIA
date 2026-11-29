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
  // @curiosia/contracts is prebuilt CommonJS (packages/contracts/dist): no transpiling needed.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      // No site can embed the platform in a frame...
      { source: '/((?!dev-courses/).*)', headers: [{ key: 'X-Frame-Options', value: 'DENY' }] },
      // ...except the dev-only course server, which the lesson player embeds from the same origin.
      { source: '/dev-courses/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ];
  },
};

export default config;
