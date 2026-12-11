import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRelay } from './relay.mjs';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(resolve(root, 'index.html'))) {
  console.error('Build the app first with npm run build.');
  process.exit(1);
}
const relay = createRelay({
  databasePath: process.env.DISMISSED_DB ?? 'var/dismissed.sqlite',
  allowedOrigin: process.env.DISMISSED_ORIGIN,
});

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.gz': 'application/gzip',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};
const securityHeaders = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
};

const server = createServer({ requestTimeout: 20000 }, async (req, res) => {
  for (const [name, value] of Object.entries(securityHeaders)) res.setHeader(name, value);
  try {
    if (await relay.handle(req, res)) return;
    const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    const asset = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!['GET', 'HEAD'].includes(req.method) || !/^(?:index\.html|manifest\.webmanifest|sw\.js|icon-\d+\.png|(?:assets|ocr)\/[A-Za-z0-9_.-]+)$/.test(asset)) {
      res.writeHead(404).end(); return;
    }
    const filename = resolve(root, asset);
    if (!existsSync(filename)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': types[extname(filename)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(filename).on('error', () => res.destroy()).pipe(res);
  } catch { if (!res.headersSent) res.writeHead(500).end(); else res.destroy(); }
});

server.listen(Number(process.env.DISMISSED_PORT ?? 4174), process.env.DISMISSED_HOST ?? '127.0.0.1', () => {
  console.log('Dismissed relay ready at ' + JSON.stringify(server.address()));
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close(() => relay.close()));
