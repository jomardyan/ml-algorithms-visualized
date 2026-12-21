const CACHE_VERSION = 'algorithms-visualized-v12';
const APP_SHELL = [
  './',
  './index.html',
  './assets/css/styles.css',
  './assets/js/app.js',
  './assets/js/math-notation.js',
  './assets/js/theme-init.js',
  './assets/js/pwa.js',
  './manifest.webmanifest',
  './docs/',
  './docs/docs.css',
  './assets/favicon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './lolisoft/site.css',
  './lolisoft/base.css',
  './lolisoft/workspace.webp',
  './lolisoft/inter-latin-wght-normal-B-_oQOMI.woff2',
  './lolisoft/manrope-latin-wght-normal-B6Sd7_ZV.woff2',
  './assets/prism/prism-tomorrow.css',
  './assets/prism/prism-core.min.js',
  './assets/prism/prism-python.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('algorithms-visualized-v') && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function load(request) {
  const navigation = request.mode === 'navigate';
  const cache = await caches.open(CACHE_VERSION).catch(() => null);
  const cached = cache && await cache.match(request, {ignoreSearch: navigation}).catch(() => null);
  if (!navigation && cached) return cached;

  try {
    const response = await fetch(request);
    if (response.status >= 500 && cached) return cached;
    if (cache && response.status === 200 && response.type === 'basic' && !response.redirected
        && !/\b(?:private|no-store)\b/i.test(response.headers.get('Cache-Control') || '')) {
      // Finish the write before the worker goes idle. Storage failures must
      // not prevent the browser displaying a successful network response.
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    if (cached) return cached;
    if (!navigation || !cache) return Response.error();
    // Returning index.html at a nested URL breaks its relative assets.
    // Send an unvisited guide to the precached directory at its actual URL.
    const docs = new URL('./docs/', self.location.href);
    const fallback = request.url.startsWith(docs.href) ? docs : new URL('./', self.location.href);
    if (new URL(request.url).pathname === fallback.pathname) return Response.error();
    return Response.redirect(fallback.href);
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  // Consent decisions must use current code. Never redirect an offline
  // analytics frame to the app itself or cache Google requests.
  if (requestUrl.pathname.startsWith('/ga4/')) return;
  event.respondWith(load(event.request));
});
