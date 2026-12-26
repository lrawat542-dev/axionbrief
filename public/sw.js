/**
 * AxionBrief Offline Service Worker
 * Uses strictly relative './' paths and scope-relative matching so GitHub Pages
 * subpath hosting (/axionbrief/) never collides with sibling github.io apps.
 */

const CACHE_NAME = 'axionbrief-v2';
const CORE_PRECACHE_URLS = ['./', './favicon.svg?v=2'];
const OPTIONAL_PRECACHE_URLS = [
  './data/edition-full.json',
  './fonts/noto-sans-devanagari-var.woff2',
];

function getScopePath() {
  const scopePathname = new URL(self.registration.scope).pathname;
  return scopePathname.endsWith('/') ? scopePathname : `${scopePathname}/`;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(CORE_PRECACHE_URLS);
        await Promise.allSettled(
          OPTIONAL_PRECACHE_URLS.map((url) =>
            cache.add(url).catch(() => {
              // Optional secondary asset unavailable; never fail SW install.
            }),
          ),
        );
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('axionbrief-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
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

  const scopePath = getScopePath();
  if (!url.pathname.startsWith(scopePath)) return;
  const relPath = url.pathname.slice(scopePath.length);

  const isHtmlNav =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');
  const isEditionJson = relPath.startsWith('data/') && relPath.endsWith('.json');
  const isStaticAsset = relPath.startsWith('assets/') || relPath.startsWith('fonts/');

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

  // Cache-first for hashed build assets and self-hosted fonts.
  if (isStaticAsset) {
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
