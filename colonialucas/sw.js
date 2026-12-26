/* COLONIA LUCAS · service worker: página siempre fresca, imágenes en caché */
const C = 'colonialucas-v3';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./','index.html','estilo.css?v=3','reglas.js?v=3','combate.js?v=3','batalla.js?v=3','juego.js?v=3','manifest.json','img/lucas.webp','fuentes/lilita.woff2','fuentes/nunito.woff2']).catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('colonialucas-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/img/')) {
    e.respondWith(caches.open(C).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(n => { const cp = n.clone(); caches.open(C).then(c => c.put(e.request, cp)); return n; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
