// Builds the static demo for GitHub Pages into frontend/out.
//
//   node scripts/build-static-demo.mjs            -> site at the domain root
//   PAGES_BASE_PATH=/curiosIA node scripts/...    -> site under /curiosIA (project pages)
//
// What changes compared with the real app (see lib/config.ts, isStaticDemo):
// - every page is plain HTML; the portals show the demo data, without login;
// - forms answer that nothing is saved (lib/static-demo/actions.ts);
// - the lessons are copied to out/lessons and played from there (out/courses/<id>
//   is the site's course page, so the packages cannot go there).
// middleware.ts and the dev course server need a server, so they are moved
// aside during the build and always put back.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const basePath = (process.env.PAGES_BASE_PATH || '').replace(/\/$/, '');
const out = path.join(frontend, 'out');

const aside = [
  [path.join(frontend, 'middleware.ts'), path.join(frontend, 'middleware.ts.static-demo')],
  [path.join(frontend, 'app', 'dev-courses'), path.join(frontend, 'app', '_dev-courses.static-demo')],
];

let status = 1;
try {
  for (const [from, to] of aside) if (existsSync(from)) renameSync(from, to);
  rmSync(out, { recursive: true, force: true });

  const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
  const result = spawnSync(process.execPath, [next, 'build'], {
    cwd: frontend,
    stdio: 'inherit',
    env: {
      ...process.env,
      STATIC_DEMO: 'true',
      PAGES_BASE_PATH: basePath,
      COURSES_URL: `${basePath}/lessons`,
      // Demo pages must never try to reach Cognito.
      COGNITO_USER_POOL_ID: '',
      COGNITO_CLIENT_ID: '',
    },
  });
  status = result.status ?? 1;
} finally {
  for (const [from, to] of aside) if (existsSync(to)) renameSync(to, from);
}

if (status === 0) {
  // same layout as the courses bucket: lessons/<id>/<version>/
  const courses = path.join(frontend, '..', 'courses');
  for (const id of readdirSync(courses)) {
    const manifest = path.join(courses, id, 'course.json');
    if (!existsSync(manifest)) continue;
    const { version } = JSON.parse(readFileSync(manifest, 'utf8'));
    cpSync(path.join(courses, id), path.join(out, 'lessons', id, version), { recursive: true });
  }
  // Serve folders that start with "_" (Next's _next/) as they are.
  writeFileSync(path.join(out, '.nojekyll'), '');
  console.log(`\nStatic demo ready in ${path.relative(process.cwd(), out) || 'out'} (base path: ${basePath || '/'})`);
}
process.exit(status);
