// Service worker: permite instalar la ruleta y usarla sin internet.
// La lista de archivos (sw-assets.js) la genera tools/stamp.py.
importScripts('sw-assets.js');

const CORE_CACHE = 'dbd-core-' + self.DBD_VERSION;
const IMG_CACHE = 'dbd-img';
const abs = p => new URL(p, self.registration.scope).href;

// Cada imagen se guarda como URL + hash: al actualizar solo se bajan las que cambiaron
const imageKeys = new Map(Object.entries(self.DBD_IMAGES)
  .map(([p, hash]) => [new URL(abs(p)).pathname, abs(p) + '?h=' + hash]));

self.addEventListener('install', event => event.waitUntil((async () => {
  const core = await caches.open(CORE_CACHE);
  await core.addAll(self.DBD_CORE.map(p => new Request(abs(p), { cache: 'reload' })));

  const images = await caches.open(IMG_CACHE);
  const have = new Set((await images.keys()).map(r => r.url));
  const missing = [...imageKeys.values()].filter(key => !have.has(key));
  for (let i = 0; i < missing.length; i += 16) {
    await Promise.all(missing.slice(i, i + 16).map(async key => {
      const res = await fetch(key, { cache: 'reload' });
      if (!res.ok) throw new Error(res.status + ' ' + key);
      await images.put(key, res);
    }));
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith('dbd-core-') && name !== CORE_CACHE) await caches.delete(name);
  }
  const images = await caches.open(IMG_CACHE);
  const wanted = new Set(imageKeys.values());
  for (const req of await images.keys()) {
    if (!wanted.has(req.url)) await images.delete(req);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;

  // Imágenes: primero la copia guardada
  const key = imageKeys.get(new URL(req.url).pathname);
  if (key) {
    event.respondWith(caches.open(IMG_CACHE).then(c => c.match(key)).then(hit => hit || fetch(req)));
    return;
  }

  // Página y código: primero la red (siempre la versión nueva) y la copia si no hay internet
  event.respondWith(fetch(req).catch(async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const page = await caches.match(abs('index.html'));
      if (page) return page;
    }
    return Response.error();
  }));
});
