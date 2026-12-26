import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Host } from './host.ts';

/** The server of a finished build: hands out the page and runs the battle, both on one port. */
const PORT = Number(process.env.PORT ?? 6001), ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'client');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.map': 'application/json' };

const host = new Host();
const server = createServer(async (req, res) => {
  const say = (code: number, text: string, type = 'text/plain') => { res.writeHead(code, { 'content-type': type }).end(text); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return say(405, 'Method not allowed');
  let path: string;
  try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); } catch { return say(400, 'Bad request'); }
  if (path === '/health') return say(200, JSON.stringify(host.health), 'application/json');
  const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
  if (!file.startsWith(ROOT + sep) || path.includes('\0')) return say(404, 'Not found');
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return say(404, 'Not found');
  // Vite puts a hash of the content into the names under /assets, so those can be kept for good.
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': info.size, 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
});

host.attach(server);
server.listen(PORT, () => console.log(`The battle is on: http://localhost:${PORT}`));
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { host.close(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref(); });
