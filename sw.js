// Offline support for Noisewater Labs HQ.
// The page and data.json: network first (so updates show), saved copy when offline.
// Fonts and synced screenshots: saved copy first, since they never change.
const CACHE = 'nw-hq-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (key, res) => caches.open(CACHE).then(c => c.put(key, res));
const cacheFirst = req => caches.match(req).then(m => m || fetch(req).then(res => { if (res.ok || res.type === 'opaque') put(req, res.clone()); return res; }));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    const key = u.origin + u.pathname;   // ignore ?t= cache-busters
    e.respondWith(fetch(req).then(res => { if (res.ok) put(key, res.clone()); return res; })
      .catch(() => caches.match(key).then(m => m || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.hostname === 'raw.githubusercontent.com' && u.pathname.includes('/shots/'))) {
    e.respondWith(cacheFirst(req));
  }
});
