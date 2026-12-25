const CACHE_NAME = 'lifeline-vet-v5';
const APP_SHELL = [
  './',
  './index.html',
  './admin.html',
  './manifest.json',
  './firebase-config.js',
  './data/vaccines.json',
  './assets/icon.svg',
  './css/tokens.css',
  './css/styles.css',
  './js/i18n.js',
  './js/portal-icons.js',
  './js/utils.js',
  './js/demo-data.js',
  './js/store.js',
  './js/ai-chat.js',
  './js/photo-check.js',
  './js/print-view.js',
  './js/doctor-profile-ui.js',
  './js/client-ui.js',
  './js/doctor-ui.js',
  './js/shop-ui.js',
  './js/app.js',
  './js/admin.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only cache same-origin static files; let Firebase / API calls go straight to network
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
