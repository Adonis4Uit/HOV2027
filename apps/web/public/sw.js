/* House of Venus service worker: fast repeat visits and a graceful offline page.
   Static files (hashed by Next) are cache-first; pages are network-first with the last copy as fallback. */
const V = "hov-v2";
const STATIC = /\/_next\/static\/|\/media\/|\/brand\/|\/payments\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never cache the dashboard, the API, auth or the bag/checkout.
  if (/\/(admin|api|account|checkout|login|register)(\/|$)/.test(url.pathname)) return;
  if (STATIC.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(V).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(V).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/pl") || new Response("Offline · House of Venus", { headers: { "Content-Type": "text/plain; charset=utf-8" } }))),
    );
  }
});

/* The app asks to keep some pages for offline use ("Keep the app offline" in the app's settings). */
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type !== "hov-cache" || !Array.isArray(d.urls)) return;
  e.waitUntil(
    caches.open(V).then((c) =>
      Promise.all(
        d.urls
          .filter((u) => typeof u === "string" && u.startsWith("/"))
          .slice(0, 20)
          .map((u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null)),
      ),
    ),
  );
});
