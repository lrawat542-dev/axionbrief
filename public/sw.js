/**
 * AxionBrief Offline Service Worker
 * Uses strictly relative './' paths so GitHub Pages subpath hosting (/axionbrief/)
 * works cleanly without root-relative assumptions.
 */

const CACHE_NAME = 'axionbrief-v1';
const PRECACHE_URLS = ['./', './favicon.svg?v=2'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (url.origin !== self.location.origin) return;

  const isHtmlNav =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');
  const isEditionJson =
    url.pathname.includes('/data/') && url.pathname.endsWith('.json');
  const isHashedAsset = url.pathname.includes('/assets/');

  // Network-first for HTML and edition JSON so new deploys & 30m refreshes arrive immediately.
  if (isHtmlNav || isEditionJson) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (isHtmlNav) return caches.match('./');
            return new Response('', { status: 503, statusText: 'Offline' });
          }),
        ),
    );
    return;
  }

  // Cache-first for hashed build assets.
  if (isHashedAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
  }
});
