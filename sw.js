
const CACHE_NAME = "fit30-v2-cache-v2";

const APP_FILES = [
  "/fit30-tracker/",
  "/fit30-tracker/index.html",
  "/fit30-tracker/manifest.webmanifest",
  "/fit30-tracker/icons/icon-192.png",
  "/fit30-tracker/icons/icon-512.png"
];

// Install
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// Activate
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key !== CACHE_NAME)
              .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Jangan mengelola gambar dari server luar
  if (url.origin !== self.location.origin) return;

  // Halaman: prioritaskan jaringan agar selalu versi terbaru
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match("/fit30-tracker/index.html")
        .then(response => response || caches.match("/fit30-tracker/"))
        )
    );
    return;
  }

  // File lokal: cache dahulu
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
