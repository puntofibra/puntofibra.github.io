// Service worker: permite instalar la app y abrirla sin conexión (la interfaz).
// Los datos (stock y movimientos) siempre van a la red: nunca se cachean.
const VERSION = 'inv-v2';
const SHELL = ['./', 'index.html', 'app.js', 'qrcode.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('inv-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return; // API: siempre red

  // Navegación: red primero, caché si no hay conexión
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const k = r.clone(); caches.open(VERSION).then(c => c.put('index.html', k)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // app.js: red primero, para que las versiones nuevas entren a la primera
  if (url.pathname.endsWith('/app.js')) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const k = r.clone(); caches.open(VERSION).then(c => c.put(req, k)); return r; }).catch(() => caches.match(req)));
    return;
  }
  // Resto (iconos, librerías CDN): caché primero y se actualiza en segundo plano
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(r => {
        if (r && (r.status === 200 || r.type === 'opaque')) { const k = r.clone(); caches.open(VERSION).then(c => c.put(req, k)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
