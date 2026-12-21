'use strict';
// Nur den explizit geöffneten lokalen App-Pfad offline bereithalten.
const index = new URL('./index.html', self.location).href;
const cacheName = 'aufgabenlotse-1-' + index;
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.add(index))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.url !== index) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put(index, response.clone());
        return response;
      } catch {
        return cache.match(index);
      }
    })(),
  );
});
