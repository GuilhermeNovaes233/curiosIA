import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Development only: serves the repository's courses/ folder so the lesson player
// works without S3/CloudFront. In production COURSES_URL points to CloudFront and
// this route answers 404. Published packages live under <id>/<version>/; here the
// version segment is ignored, since the repository holds only the current one.

const ROOT = path.resolve(process.cwd(), '..', 'courses');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const segments = (await params).path;
  if (/^\d+\.\d+\.\d+$/.test(segments[1] ?? '')) segments.splice(1, 1);
  const file = path.resolve(ROOT, ...segments);
  if (!file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(body, {
      headers: { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
