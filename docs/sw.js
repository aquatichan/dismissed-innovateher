
const cacheName = 'dismissed-app-' + "assets/index-gdkreeej.js";
const shell = ["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./assets/index-gdkreeej.js","./assets/html2canvas-D4BxJuFR.js","./assets/imageReader-CraqUY_x.js","./assets/index.es-CcN3P82k.js","./assets/pdf-B_qg0vHM.js","./assets/purify.es-B_dfWLHp.js","./assets/index-D5PG39Fs.css","./assets/worker-DTtalkDz.js"];
const ocr = new Set(["ocr/worker.js","ocr/core.js","ocr/eng.traineddata.gz"]);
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
