const prefix = 'astrok-offline-' + self.registration.scope + ':';
const cacheName = prefix + '__CACHE_VERSION__';
const files = __ASSET_LIST__;
const scope = self.registration.scope;
const assets = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      for (let offset = 0; offset < files.length; offset += 25) {
        await cache.addAll(files.slice(offset, offset + 25).map(file => new Request(new URL(file, scope), { cache: 'reload' })));
      }
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  const target = request.mode === 'navigate' && (url.href === scope || url.href === scope + 'index.html') ? scope + 'index.html' : url.href;
  if (!assets.has(target)) return;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(target)) || fetch(request)));
});
