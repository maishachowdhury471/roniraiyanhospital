/* Roni Rayan Hospital — Service Worker (project root)
   Registered as "sw.js" from index.html, so its scope is the whole site.
   Cache-first for static assets, network-first for page navigations,
   with a Bangla offline fallback when neither network nor cache responds. */
var CACHE_NAME = "roni-rayan-hospital-v2";
var CORE_ASSETS = [
  "./",
  "./index.html",
  "manifest.webmanifest",
  "assets/manifest.webmanifest",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/apple-touch-icon.png",
  "assets/hero.webp",
  "assets/building.webp",
  "assets/ward.jpg",
  "assets/ct.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS).catch(function () { /* one missing file must not block install */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) return cached;
          return caches.match("./index.html").then(function (home) {
            if (home) return home;
            return new Response(
              "<!doctype html><html lang='bn'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — Roni Rayan Hospital</title><body style='font-family:sans-serif;text-align:center;padding:40px 20px;color:#124e5e'><h1>Roni Rayan Hospital</h1><p>📶 আপনি এখন অফলাইনে আছেন। ইন্টারনেট সংযোগ ফিরে এলে আবার চেষ্টা করুন।</p><p>জরুরি প্রয়োজনে কল করুন: <a href='tel:+8801727687830' style='color:#009688;font-weight:700'>01727687830</a></p></body></html>",
              { headers: { "Content-Type": "text/html; charset=utf-8" } }
            );
          });
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && (res.type === "basic" || res.type === "cors")) {
          var copy2 = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy2); });
        }
        return res;
      });
    })
  );
});
