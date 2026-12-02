const CACHE_NAME = 'pearl-pets-v37';
const APP_FILES = [
  './',
  './index.html',
  './styles.css?v=21',
  './ocean-theme.css?v=21',
  './app.js?v=21',
  './products.json?v=21',
  './manifest.webmanifest?v=21',
  './assets/app-icon-192.png',
  './assets/app-icon-192.png?v=21',
  './assets/app-icon-512.png',
  './assets/pearl-logo.png',
  './assets/pearl-icon.svg',
  './assets/hero-showroom.jpg',
  './assets/zone-aquarium.jpg',
  './assets/zone-cats.jpg',
  './assets/zone-birds.jpg',
  './assets/zone-small-pets.jpg',
  './assets/prod-feather-wand.jpg',
  './assets/prod-fish-flakes.jpg',
  './assets/prod-water-care.jpg',
  './assets/prod-wall-aquarium.jpg',
  './assets/prod-aquarium-stand.jpg',
  './assets/prod-betta-fish.jpg',
  './assets/pet-chicken.jpg',
  './assets/pet-gini-fowl.jpg',
  './assets/pet-emu.jpg',
  './assets/pet-pigeon.jpg',
  './assets/pet-mice.jpg',
  './assets/pet-cockatiel.jpg',
  './assets/pet-conure.jpg',
  './assets/pet-parrot.jpg',
  './assets/pet-budgie.jpg',
  './assets/pet-finches.jpg',
  './assets/pet-angelfish.jpg',
  './assets/pet-flowerhorn.jpg',
  './assets/pet-koi.jpg',
  './assets/pet-water-plants.jpg',
  './assets/pet-dog-food.jpg',
  './assets/pet-rabbit.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(request, fallbackUrl) {
  return fetch(request, { cache: 'no-store' })
    .then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    })
    .catch(() => caches.match(request).then(cached => cached || (fallbackUrl ? caches.match(fallbackUrl) : Response.error())));
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || url.pathname.endsWith('/products.json')) {
    event.respondWith(networkFirst(request, request.mode === 'navigate' ? './index.html' : undefined));
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => Response.error()))
  );
});
