// La IA (pesada, no cambia) se guarda; lo demás se pide siempre a la red y la copia es para cuando no hay conexión.
const APP = 'cuentacam-app', IA = 'cuentacam-ia-2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('cuentacam-') && k !== APP && k !== IA) await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('version.json')) return;
  const ia = u.pathname.includes('/cuentacam/ia/') || u.pathname.endsWith('.tflite');
  if (!ia && u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(ia ? IA : APP);
    if (ia) {
      const g = await c.match(e.request.url); if (g) return g;
      const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()).catch(() => {}); return r;
    }
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; }
    catch (x) { return (await c.match(e.request, { ignoreSearch: true })) || Promise.reject(x); }
  })());
});
