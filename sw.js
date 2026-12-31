// SYLLABIXAI service worker: offline shell, API always network.
const CACHE = 'syllabixai-v12';
const SHELL = ['/', '/index.html','/app1.js','/app2.js','/app3.js','/app4.js', '/manifest.json','/icon.svg','/icon-192.png','/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'syllabixai-offline-packs').map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // API: network only, never cached (auth, AI, user data).
  if (url.pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET') return;

  // Page navigations: network-first, fall back to cached shell offline.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          if (url.pathname === '/' || url.pathname === '/index.html') { caches.open(CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => {}); }
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  // Static assets: cache-first, refresh in background.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
