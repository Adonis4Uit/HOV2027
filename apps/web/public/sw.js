/* House of Venus service worker: fast repeat visits, and the HOV APP without internet.
   - Static files (hashed by Next) are cache-first; pages are network-first with the last copy as fallback.
   - /hovapp: when the network fails (or takes too long) pages, program files and pictures come from the copy the phone
     keeps (lib/offline/pack.ts writes it: «hov-pack» = files, «hov-docs-…» = pages, /__pack/meta = which one is good).
   Everything of the app is used only when the network does not answer: online, the site is always the live one. */
const V = "hov-v2";
const PACK = "hov-pack";
const LAB = "hov-lab";
const KEEP = (k) => k === V || k === PACK || k === LAB || k === "hov-mine" || k.startsWith("hov-docs-");
const STATIC = /\/_next\/static\/|\/media\/|\/brand\/|\/payments\/|^\/i18n\//;
const APP = /^\/(?:(pl|en|it)\/)?hovapp(?:\/(?!admin(?:\/|$))|$)/;
/** The face scanner's own files (they never change under the same address). */
const LABS = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe\/|storage\.googleapis\.com\/mediapipe-models\/)/;
const SITE = /^https:\/\/(?:www\.)?houseofvenus\.pl(?=\/)/;
const STORAGE = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !KEEP(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

/** The page as it is now: the browser's own copy is only used after asking the site («304, nothing new»). Without this a returning
    visitor saw the page of her last visit, even after a publication. */
const live = (req) => fetch(req, { cache: "no-cache" }).catch((x) => { if (x && x.name === "TypeError" && self.navigator.onLine !== false) return fetch(req); throw x; });

const packMeta = () => caches.open(PACK).then((c) => c.match("/__pack/meta")).then((r) => (r ? r.json() : null)).catch(() => null);
/** Asked by a page of the app. A picture of another address hides its page: without a network any of them may be. */
const fromApp = (req) => self.navigator.onLine === false || askedByApp(req);
const askedByApp = (req) => { try { return APP.test(new URL(req.referrer).pathname); } catch { return false; } };

/** A picture or file of the copy: itself, or the lighter version kept under /__img?u=<address>. */
async function fromPack(url) {
  const c = await caches.open(PACK);
  const own = url.origin === self.location.origin || SITE.test(url.href);
  const raw = (url.pathname === "/_next/image" ? url.searchParams.get("url") || "" : own ? url.pathname : url.origin + url.pathname).replace(SITE, "").split("#")[0];
  for (const r of [raw, raw.replace("/hd/", "/")]) {
    const hit = (await c.match("/__img?u=" + encodeURIComponent(r))) || (await c.match(r));
    if (hit) return hit;
  }
  // The texts: a page kept with another version still speaks (the file asked for names the version inside).
  const m = url.pathname.match(/^\/i18n\/([a-z]{2})-/);
  if (m) {
    for (const r of await c.keys()) if (new URL(r.url).pathname.startsWith(`/i18n/${m[1]}-`)) {
      const js = await (await c.match(r)).text(), v = url.pathname.slice(6, -3);
      return new Response(js.replace(/\["[a-z]{2}-[0-9a-f]{12}"\]/, `["${v}"]`), { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
    }
  }
  return caches.match(url.href);
}

const NOTE = {
  pl: ["Ta strona potrzebuje internetu", "Reszta aplikacji działa dalej bez połączenia.", "Wróć do aplikacji"],
  en: ["This page needs the internet", "The rest of the app goes on working without it.", "Back to the app"],
  it: ["Questa pagina ha bisogno di internet", "Il resto dell'app continua a funzionare anche senza.", "Torna all'app"],
};
const note = (l) => {
  const t = NOTE[l] || NOTE.pl;
  return new Response(
    `<!doctype html><html lang="${l}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>HOV Venus App</title><style>html,body{margin:0;height:100%;background:#0a0710;color:#f3ece1;font-family:system-ui,sans-serif}main{min-height:100%;box-sizing:border-box;padding:32px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center}b{font-size:44px;font-weight:400;color:#e3c27e}h1{font-size:21px;font-weight:600;margin:0}p{margin:0;color:#cbbfae;line-height:1.5}a{margin-top:8px;border-radius:99px;padding:13px 28px;background:#e9d8b4;color:#120d18;text-decoration:none;font-weight:600}</style><main><b>♀</b><h1>${t[0]}</h1><p>${t[1]}</p><a href="/${l}/hovapp">${t[2]}</a></main></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
};

async function appDoc(url, meta) {
  const path = url.pathname.replace(/\/+$/, "");
  const m = path.match(APP);
  if (!meta) return caches.open(V).then((c) => c.match(url.pathname, { ignoreSearch: true }));
  if (!m || !m[1]) return Response.redirect(`${self.location.origin}/${meta.locale}${path || "/hovapp"}`, 302);
  const docs = await caches.open(meta.docs);
  const hit = await docs.match(path);
  if (hit) return hit;
  const seen = await caches.open(V).then((c) => c.match(url.pathname, { ignoreSearch: true }));
  if (seen) return seen;
  // The same page in the language that was kept.
  if (m[1] !== meta.locale && (await docs.match(path.replace(/^\/\w\w/, `/${meta.locale}`)))) return Response.redirect(`${self.location.origin}${path.replace(/^\/\w\w/, `/${meta.locale}`)}`, 302);
  return note(m[1]);
}

/** A page of the app: the live one; the copy when the network fails or has not answered after six seconds. */
async function appPage(req, url) {
  const meta = await packMeta();
  const net = live(req).then((res) => {
    if (res.ok && res.type === "basic") {
      const copy = res.clone();
      caches.open(V).then((c) => c.put(url.pathname, copy)).catch(() => undefined);
    }
    return res;
  });
  const kept = async () => (await appDoc(url, meta)) || note((url.pathname.match(APP) || [])[1] || "pl");
  if (!meta) return net.catch(kept);
  const slow = new Promise((r) => setTimeout(r, self.navigator.onLine === false ? 0 : 6000)).then(() => appDoc(url, meta)).then((d) => d || net);
  try {
    return await Promise.race([net, slow]);
  } catch {
    return kept();
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (LABS.test(url.href)) {
    if (!fromApp(req)) return;
    e.respondWith(caches.open(LAB).then((c) => c.match(url.href).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(url.href, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== self.location.origin) {
    if ((STORAGE.test(url.href) || SITE.test(url.href)) && fromApp(req)) e.respondWith(fetch(req).catch((x) => fromPack(url).then((hit) => { if (hit) return hit; throw x; })));
    return;
  }
  // The page that writes the copy asks the network itself.
  if (req.headers.get("x-hov-pack")) return;
  if (url.pathname === "/_next/image" || url.pathname.startsWith("/gen/")) {
    if (fromApp(req)) e.respondWith(fetch(req).catch((x) => fromPack(url).then((hit) => { if (hit) return hit; throw x; })));
    return;
  }
  if (req.mode === "navigate" && APP.test(url.pathname)) {
    e.respondWith(appPage(req, url));
    return;
  }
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
              caches.open(V).then((c) => c.put(req, copy)).catch(() => undefined);
            }
            return res;
          }).catch((x) => fromPack(url).then((h) => { if (h) return h; throw x; })),
      ),
    );
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(
      live(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(V).then((c) => c.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/pl") || new Response("Offline · House of Venus", { headers: { "Content-Type": "text/plain; charset=utf-8" } }))),
    );
  }
});

self.addEventListener("message", (e) => {
  const d = e.data || {};
  // Signing out: what belonged to the account leaves the phone.
  if (d.type === "hov-forget") {
    e.waitUntil(Promise.all([caches.delete("hov-mine"), caches.open(V).then((c) => c.keys().then((ks) => Promise.all(ks.filter((r) => APP.test(new URL(r.url).pathname)).map((r) => c.delete(r)))))]));
    return;
  }
  // The first version of «Keep the app offline» (pages still open while the site is updated).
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

/* Notifications of the phone (supabase/functions/hov-push): t title, b text, u page to open, g group, i wide picture, l language.
   They arrive with the site closed; a touch opens the page in the window that is already there, else in a new one. */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* a message without a text */ }
  e.waitUntil(self.registration.showNotification(d.t || "House of Venus", {
    body: d.b || "", lang: d.l || undefined, tag: d.g || undefined, renotify: !!d.g, image: d.i || undefined,
    icon: "/brand/icon-192.png", badge: "/brand/badge-96.png", data: { u: d.u || "/" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let to = new URL((e.notification.data && e.notification.data.u) || "/", self.location.origin);
  // The messages carry the address of the live site; a test copy opens its own page.
  if (SITE.test(to.href)) to = new URL(to.pathname + to.search + to.hash, self.location.origin);
  e.waitUntil((async () => {
    const same = to.origin === self.location.origin;
    const list = same ? await self.clients.matchAll({ type: "window", includeUncontrolled: true }) : [];
    const app = (u) => APP.test(new URL(u).pathname);
    const w = list.find((c) => new URL(c.url).pathname === to.pathname) || list.find((c) => app(c.url) === app(to.href));
    if (w) {
      try { await w.focus(); await w.navigate(to.href); return; } catch { /* a page the worker may not move: a new window */ }
    }
    await self.clients.openWindow(to.href);
  })());
});
