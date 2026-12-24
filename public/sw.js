// Network only. Signed-in pages are never cached on the device.
const OFFLINE = "/offline.html";
self.addEventListener("install", (e) => e.waitUntil(caches.open("offline-v1").then((c) => c.add(OFFLINE))));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});
