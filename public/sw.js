const OCR_CACHE = "nameplate-ocr-v1";
const STATIC_CACHE = "jobwalk-static-v1";
const PAGE_CACHE = "jobwalk-pages-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function isLocalHost(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function isPageRequest(request, url) {
  if (request.method !== "GET") return false;
  if (url.pathname.startsWith("/api/")) return false;
  if (request.mode === "navigate") return true;
  if (url.searchParams.has("_rsc")) return true;
  return request.headers.get("RSC") === "1";
}

async function cacheFirst(cacheName, request) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(cacheName, request) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      return new Response("You are offline. Open this page once while online, then try again.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/ocr/")) {
    event.respondWith(cacheFirst(OCR_CACHE, event.request));
    return;
  }

  if (isLocalHost(url.hostname)) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(cacheFirst(STATIC_CACHE, event.request));
    return;
  }

  if (isPageRequest(event.request, url)) {
    event.respondWith(networkFirst(PAGE_CACHE, event.request));
  }
});
