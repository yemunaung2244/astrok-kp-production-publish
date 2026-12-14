const prefix = 'astrok-offline-' + self.registration.scope + ':';
const cacheName = prefix + '__CACHE_VERSION__' + ':checked';
const files = __ASSET_LIST__;
const scope = self.registration.scope;
const assets = new Set(files.map(file => new URL(file, scope).href));
const indexUrl = new URL('index.html', scope).href;

async function usableIndex(response) {
  return response?.ok && (await response.clone().text()).includes('<div id="app">');
}

async function openApp(request) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request, { cache: 'reload', signal: AbortSignal.timeout(5000) });
    if (await usableIndex(response)) return response;
  } catch {
    // A slow or interrupted connection can still use the installed app.
  }
  const installed = await cache.match(indexUrl);
  if (await usableIndex(installed)) return installed;
  return new Response('AstroK Pro could not load. Check your connection and reload this page.', {
    status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      for (let offset = 0; offset < files.length; offset += 25) {
        const batch = files.slice(offset, offset + 25);
        await cache.addAll(batch.map(file => new Request(new URL(file, scope), { cache: 'reload' })));
        const responses = await Promise.all(batch.map(file => cache.match(new URL(file, scope))));
        if (responses.some(response => response?.headers.get('Content-Length') === '0')) {
          throw new Error('Incomplete AstroK Pro download');
        }
      }
      if (!await usableIndex(await cache.match(indexUrl))) throw new Error('Invalid AstroK Pro homepage');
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
  if (request.mode === 'navigate' && (url.href === scope || url.href === indexUrl)) {
    event.respondWith(openApp(request));
    return;
  }
  const target = url.href;
  if (!assets.has(target)) return;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(target)) || fetch(request)));
});
