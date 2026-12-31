/* LUCASDOKU · service worker: página siempre fresca, imágenes en caché */
const C = 'lucasdoku-v10';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./','index.html','estilo.css?v=10','skins.js?v=10','skins/lucas/skin.css?v=10','motor.js?v=10','niveles.js?v=10','fx.js?v=10','juego.js?v=10','cuenta.js?v=10','bichos.js?v=10','peques-niveles.js?v=10','peques.js?v=10','voz.js?v=10','enlace.js?v=10','dobles.js?v=10','qrcode.min.js','manifest.json','icon192.png','fuentes/oxanium.woff2','fuentes/nunito.woff2',...['quieto','saltando','celebrando','golpeado','serio'].flatMap(n=>['skins/lucas/'+n+'.webp','skins/lucas/'+n+'_p.webp'])]).catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('lucasdoku-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.(webp|mp3)$/.test(u.pathname)) {
    e.respondWith(caches.open(C).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(n => { const cp = n.clone(); caches.open(C).then(c => c.put(e.request, cp)); return n; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
