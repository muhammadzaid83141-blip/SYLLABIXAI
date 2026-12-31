// SYLLABIXAI service worker v15: network-first for HTML/JS so fixes reach
// users immediately (old cache-first JS trapped stale login code).
// Cache is only an offline fallback. API always network.
const CACHE = 'syllabixai-v15';
const SHELL = ['/', '/index.html','/app1.js?v=15','/app2.js?v=15','/app3.js?v=15','/app4.js?v=15','/motion.js?v=15','/features.js?v=15', '/motion.css?v=15','/manifest.json','/icon.svg','/icon-192.png','/icon-512.png'];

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
  if (url.pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET') return;

  const isCode = event.request.mode === 'navigate'
    || /\.(?:html|js|css|json)$/.test(url.pathname)
    || url.pathname === '/';
  if (isCode) {
    // Network-first: always fresh code when online, cache only offline.
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((r) => r || caches.match('/index.html')))
    );
    return;
  }

  // Images/icons: cache-first, refresh in background.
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
