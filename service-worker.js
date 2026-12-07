const CACHE_PREFIX = 'myby-static-';
const CACHE_VERSION = '2026-12-07-1';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const STATIC_ASSETS = [
  '/icon/logo.png',
  '/icon/logo-192.png',
  '/icon/logo-512.png',
  '/icon/favicon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation and HTML are network-first with no browser HTTP cache.
  // This prevents an old page from masking a newly published section.
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(fetch(new Request(request, { cache: 'no-store' })).catch(() =>
      new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>MYBY</title><body style="font-family:system-ui;text-align:center;padding:3rem;background:#111;color:#fff"><h1>لا يوجد اتصال بالإنترنت</h1><p>تحقق من اتصالك ثم أعد فتح MYBY.</p></body></html>', {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
      })
    ));
    return;
  }

  // Only explicitly listed, versioned brand assets are cached. HTML, section data,
  // manifests and API responses are deliberately never stored by this worker.
  if (STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request, { cache: 'no-store' });
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});