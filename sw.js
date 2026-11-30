// Offline helper: lets phones install Stone's AI Video as an app and open it without network.
// Always tries the network first, so updates show up right away; the saved copy is only a fallback.
const CACHE = 'stoneai-v1';
const SHELL = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/manifest.webmanifest',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Only this site's own pages, scripts, styles and pictures. Never videos, admin or other sites.
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.headers.has('range') || req.destination === 'video' || req.destination === 'audio') return;
  if (url.pathname.startsWith('/admin')) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : Response.error()))),
  );
});
