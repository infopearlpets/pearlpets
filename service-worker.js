const CACHE_NAME = 'pearl-pets-v31';
const APP_FILES = [
  './',
  './index.html',
  './styles.css?v=15',
  './ocean-theme.css?v=15',
  './app.js?v=14',
  './products.json?v=12',
  './manifest.webmanifest',
  './assets/pearl-logo.png',
  './assets/pearl-icon.svg',
  './assets/hero-showroom.jpg',
  './assets/zone-aquarium.jpg',
  './assets/zone-cats.jpg',
  './assets/zone-birds.jpg',
  './assets/zone-small-pets.jpg',
  './assets/prod-feather-wand.jpg',
  './assets/prod-fish-flakes.jpg',
  './assets/prod-water-care.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
