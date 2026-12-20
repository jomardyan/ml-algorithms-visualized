const CACHE_VERSION = 'algorithms-visualized-v9';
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
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') return response;
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});
