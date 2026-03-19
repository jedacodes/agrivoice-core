const CACHE_NAME = 'agrivoice-offline-cache-v4';

// Add the default app content here
const URLS_TO_CACHE = [
  '/',
  '/manifest.json',
  '/crops_nigeria.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache');
      return cache.addAll(URLS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => 
      Promise.all(cacheNames.map((cacheName) => {
        if (cacheName !== CACHE_NAME) {
          return caches.delete(cacheName);
        }
      }))
    )
  );
});

self.addEventListener('fetch', (event) => {
  // Use a Network-First, fallback to Cache strategy so the app always receives updates
  // For Transformers.js models, they handle their own caching via browser cache API.
  event.respondWith(
    fetch(event.request).then(response => {
      // Check if we received a valid response
      if (!response || response.status !== 200 || response.type !== 'basic') {
        return response;
      }

      // Clone the response and cache it for offline use
      const responseToCache = response.clone();
      caches.open(CACHE_NAME).then(cache => {
        if (event.request.method === "GET" && !event.request.url.startsWith("chrome-extension")) {
           cache.put(event.request, responseToCache);
        }
      });

      return response;
    }).catch(() => {
      // If network fails, fallback to cache
      return caches.match(event.request);
    })
  );
});
