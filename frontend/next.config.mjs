import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');

// Static demo for GitHub Pages (scripts/build-static-demo.mjs sets these).
const staticDemo = process.env.STATIC_DEMO === 'true';
// Project pages live under /<repository>, e.g. https://user.github.io/curiosIA
const basePath = staticDemo ? process.env.PAGES_BASE_PATH || '' : '';

const securityHeaders = [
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

/** @type {import('next').NextConfig} */
const config = {
  // - static demo: plain files (out/) for GitHub Pages;
  // - Docker image: lean Node server (the Dockerfile sets NEXT_STANDALONE=true).
  //   On Windows, standalone mode fails without permission to create symlinks.
  output: staticDemo ? 'export' : process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  basePath: basePath || undefined,
  // lib/asset.ts prefixes files in public/ with it (plain <img> tags do not get the base path)
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: staticDemo,
  // monorepo: trace dependencies from the repository root
  outputFileTracingRoot: root,
  // @curiosia/contracts is prebuilt (packages/contracts/dist): no transpiling needed.
  poweredByHeader: false,
  // Headers need a server; GitHub Pages cannot send them.
  ...(staticDemo ? {} : { headers: async () => securityHeaders }),
  webpack(webpackConfig, { webpack }) {
    if (staticDemo) {
      // No server, no server actions: swap every action module for client-side stubs.
      const stub = path.join(here, 'lib/static-demo/actions.ts');
      webpackConfig.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/(^|[\\/])actions([\\/]auth)?$/, (resource) => {
          if (!resource.context.includes('node_modules')) resource.request = stub;
        }),
      );
    }
    return webpackConfig;
  },
};

export default config;
