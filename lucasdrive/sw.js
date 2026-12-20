const CACHE = 'lucasdrive-v45';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/tesla-core.js', 'js/protos.json', 'js/vendor/protobuf.min.js', 'js/vendor/qrcode.js',
  'img/lucas-ojos-1.webp', 'img/lucas-ojos-2.webp', 'img/lucas-ojos-3.webp', 'img/lucas-llave.webp', 'img/lucas-cargador.webp', 'img/lucas-error.webp', 'img/coche-1.webp', 'img/coche-2.webp', 'img/coche-3.webp', 'img/icono-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
// Red primero (para recibir cambios), caché si no hay conexión. Nunca cachea el servidor.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
