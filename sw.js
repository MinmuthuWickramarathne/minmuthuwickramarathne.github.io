/*
 * sw.js - service worker for offline support
 * Author: Minmuthu Wickramarathne
 *
 * Strategy:
 *   - Pages, CSS, JS and images: "network first". Visitors always get the newest
 *     version when online; the saved copy is only used when the network fails.
 *     This matters for a site that changes often, so nobody sees a stale page.
 *   - Google Fonts: "cache first", since font files never change.
 *   - If a page isn't saved and the visitor is offline, show the home page.
 *
 * Bump VERSION to clear old caches after big changes.
 */
const VERSION = 'v4';
const CACHE = 'site-' + VERSION;
const FONTS = 'fonts-' + VERSION;

// Saved when the service worker installs, so the main pages work offline straight away.
const PRECACHE = [
  '/', '/index.html', '/research.html', '/projects.html', '/about.html', '/cv.html', '/404.html',
  '/css/style.css', '/js/main.js', '/js/hero-gl.js', '/js/bone-scan.js', '/assets/bone-scan.webp', '/assets/photo.webp', '/assets/icon-192.png', '/assets/Minmuthu-Wickramarathne-CV.pdf', '/manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

// Remove caches from older versions.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: serve from cache, fetch and save on first use.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS).then(cache => cache.match(req).then(hit => hit || fetch(req).then(res => {
        cache.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  // Everything else from other sites (e.g. LinkedIn links) is left alone.
  if (url.origin !== location.origin) return;

  // This site: network first, then the saved copy, then the home page for page requests.
  event.respondWith(
    fetch(req)
      .then(res => {
        // Copy the response before returning it: a response body can only be read once.
        // Only full responses (200) can be saved; PDF viewers also ask for parts of a file (206).
        if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(cache => cache.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(hit => hit || (req.mode === 'navigate' ? caches.match('/') : Response.error())))
  );
});
