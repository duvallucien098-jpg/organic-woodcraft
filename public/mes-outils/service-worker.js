const cacheName = "organic-woodcraft-lanceur-v1";
const home = "/mes-outils/";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName)
    .then((cache) => cache.addAll([home, home + "logo-dore-512.png"]))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(home)) return;
  event.respondWith(fetch(event.request).catch(async (error) => {
    const cached = await caches.match(event.request.mode === "navigate" ? home : event.request);
    if (cached) return cached;
    throw error;
  }));
});
