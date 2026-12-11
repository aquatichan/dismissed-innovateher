import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const ocrFiles = {
  '/ocr/worker.js': 'node_modules/tesseract.js/dist/worker.min.js',
  '/ocr/core.js': 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
  '/ocr/eng.traineddata.gz': 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
};

export default defineConfig({
  base: './',
  plugins: [{
    name: 'dismissed-offline-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const key = (request.url ?? '').split('?')[0];
        if (!Object.hasOwn(ocrFiles, key)) return next();
        response.setHeader('Content-Type', key.endsWith('.js') ? 'text/javascript' : 'application/gzip');
        response.end(readFileSync(ocrFiles[key]));
      });
    },
    generateBundle(_, bundle) {
      for (const [url, path] of Object.entries(ocrFiles)) {
        this.emitFile({ type: 'asset', fileName: url.slice(1), source: readFileSync(path) });
      }
      const assets = Object.keys(bundle).filter(name => /\.(js|css)$/.test(name));
      const version = assets.find(name => /index-.*\.js$/.test(name)) ?? assets.join('|');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const cacheName = 'dismissed-app-' + ${JSON.stringify(version)};
const shell = ${JSON.stringify(['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', ...assets.map(name => './' + name)])};
const ocr = new Set(${JSON.stringify(Object.keys(ocrFiles).map(name => name.slice(1)))});
const root = new URL('./', self.location.href);
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell))));
self.addEventListener('activate', event => event.waitUntil(Promise.all([
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('dismissed-app-') && key !== cacheName).map(key => caches.delete(key)))),
  self.clients.claim()
])));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || url.pathname.startsWith(root.pathname + 'api/')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(cacheName).then(cache => cache.match('./index.html'))));
    return;
  }
  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok && ocr.has(url.pathname.slice(root.pathname.length))) await cache.put(event.request, response.clone());
    return response;
  }));
});
` });
    },
  }],
});
