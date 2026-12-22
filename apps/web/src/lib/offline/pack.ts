"use client";
/**
 * The copy of the HOV APP kept on the phone. The page downloads it (it goes on where it stopped), public/sw.js serves
 * it when the network does not answer.
 * - «hov-pack»: program files by address, pictures under /__img?u=<address> (the light version made by the site);
 *   /__pack/meta = the copy in use, /__pack/sizes = bytes of every file.
 * - «hov-docs-<rev>»: the pages of one language. A new set replaces the old one only when it is complete.
 */
export type PackMeta = { rev: string; build: string; locale: string; at: number; files: number; pages: number; bytes: number; docs: string };
export type PackState = { state: "idle" | "run" | "error" | "full"; done: number; total: number };
type Info = { off?: boolean; rev: string; build: string; docs: string[]; files: string[]; pics: string[]; raw: string[]; skip: string[] };

const PACK = "hov-pack", DOCS = "hov-docs-", META = "/__pack/meta", SIZES = "/__pack/sizes";
const CHECK = "hov.pack.checked", OWN = "hov.pack.off";
const H = { "x-hov-pack": "1" };
export const packable = () => typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;

let now: PackState = { state: "idle", done: 0, total: 0 };
const say = (s: PackState) => { now = s; window.dispatchEvent(new CustomEvent<PackState>("hov:pack", { detail: s })); };
export const packState = () => now;

export async function packMeta(): Promise<PackMeta | null> {
  if (!packable()) return null;
  try {
    const r = await (await caches.open(PACK)).match(META);
    return r ? ((await r.json()) as PackMeta) : null;
  } catch {
    return null;
  }
}
/** The member's own choice on this phone: "1" = never by itself. */
export const autoOff = () => { try { return localStorage.getItem(OWN) === "1"; } catch { return false; } };
export const setAutoOff = (v: boolean) => { try { if (v) localStorage.setItem(OWN, "1"); else localStorage.removeItem(OWN); } catch { /* storage blocked */ } };
export const lastCheck = () => { try { return Number(localStorage.getItem(CHECK)) || 0; } catch { return 0; } };

const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { "Content-Type": "application/json" } });
const light = (u: string) => /\.(webp|png|jpe?g|avif)$/i.test(u) && !/^\/(brand|payments)\/|^\/media\/(tabs|textures)\//.test(u);
/** The site's own pictures are known by their path, however the page writes the address. */
const own = (u: string) => u.replace(/^https:\/\/(?:www\.)?houseofvenus\.pl(?=\/)/, "").split("#")[0]!;
const keyOf = (u: string) => (light(own(u)) ? `/__img?u=${encodeURIComponent(own(u))}` : own(u));
const addressOf = (u: string) => (light(own(u)) ? `/_next/image?url=${encodeURIComponent(u.split("#")[0]!)}&w=640&q=75` : own(u));

/** The pictures a page names, in its tags and in the data it carries. */
function picturesOf(html: string): string[] {
  const t = html.replace(/\\"/g, '"').replace(/\\u0026|&amp;/g, "&");
  const out = new Set<string>();
  for (const m of t.matchAll(/\/_next\/image\?url=([^&"\s]+)/g)) { try { out.add(decodeURIComponent(m[1]!)); } catch { /* not an address */ } }
  for (const m of t.matchAll(/["'(=,\s](\/(?:media|brand|payments|gen)\/[\w\-./%]+\.(?:webp|png|jpe?g|svg|avif))/g)) out.add(m[1]!);
  for (const m of t.matchAll(/https:\/\/(?:www\.)?houseofvenus\.pl\/(?:gen|files|media)\/[^"'\s\\)<>]+?\.(?:webp|png|jpe?g|avif)/g)) out.add(m[0]!);
  for (const m of t.matchAll(/https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/[^"'\s\\)<>]+?\.(?:webp|png|jpe?g|avif)/g)) out.add(m[0]!);
  return [...out];
}

/** Runs `work` over `list`, five at a time; stops when the network is gone. */
async function each<T>(list: T[], work: (x: T) => Promise<void>, many = 5) {
  let i = 0, bad = 0;
  await Promise.all(Array.from({ length: many }, async () => {
    while (i < list.length) {
      const x = list[i++]!;
      try { await work(x); bad = 0; } catch (e) {
        if (e instanceof DOMException && e.name === "QuotaExceededError") throw e;
        if (++bad > 8 || navigator.onLine === false) throw new Error("network");
      }
    }
  }));
}

let running: Promise<PackMeta | null> | null = null;
/** Brings the copy up to date (or makes it). Answers the copy in use, null when it could not be finished. */
export function runPack(locale: string, force = false): Promise<PackMeta | null> {
  running ??= (async () => {
    const lock = navigator.locks ? <T,>(f: () => Promise<T>) => navigator.locks.request("hov-pack", f) : <T,>(f: () => Promise<T>) => f();
    return lock(() => build(locale, force));
  })().catch((e) => {
    say({ ...now, state: e instanceof DOMException && e.name === "QuotaExceededError" ? "full" : "error" });
    return null;
  }).finally(() => { running = null; }) as Promise<PackMeta | null>;
  return running;
}

async function build(locale: string, force: boolean): Promise<PackMeta | null> {
  const old = await packMeta();
  const r = await fetch(`/api/hovapp/pack?l=${locale}`, { cache: "no-store" });
  if (!r.ok) throw new Error("network");
  const info = (await r.json()) as Info;
  if (info.off) { await dropPack(); return null; }
  try { localStorage.setItem(CHECK, String(Date.now())); } catch { /* storage blocked */ }
  if (old && !force && old.rev === info.rev && old.locale === locale) { say({ state: "idle", done: 0, total: 0 }); return old; }
  void navigator.storage?.persist?.().catch(() => false);

  const c = await caches.open(PACK);
  const sizes: Record<string, number> = await c.match(SIZES).then((x) => (x ? x.json() : {})).catch(() => ({}));
  const have = new Set((await c.keys()).map((q) => { const u = new URL(q.url); return u.pathname + u.search; }));
  const want = new Map<string, string>();
  const wish = (u: string) => { if (!info.skip.some((x) => u.startsWith(x))) want.set(keyOf(u), addressOf(u)); };
  info.files.forEach((u) => want.set(u, u));
  info.raw.forEach((u) => want.set(u, u));
  info.pics.forEach(wish);

  let done = 0, total = info.docs.length + want.size;
  const step = () => say({ state: "run", done: ++done, total });
  say({ state: "run", done: 0, total });

  // Pages first (small): they say which pictures they show. They are used only at the end, all together.
  const name = `${DOCS}${locale}-${info.rev}`;
  const docs = await caches.open(name);
  let pages = 0, docBytes = 0;
  await each(info.docs, async (u) => {
    const res = await fetch(u, { headers: H, credentials: "same-origin", cache: "no-store" });
    if (res.ok && !res.redirected) {
      const html = await res.text();
      picturesOf(html).forEach(wish);
      await docs.put(u, new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
      pages++; docBytes += html.length;
    }
    step();
  }, 3);
  if (pages < info.docs.length / 2) throw new Error("network");

  total = info.docs.length + want.size;
  await each([...want], async ([key, address]) => {
    if (!have.has(key)) {
      const res = await fetch(address, address.startsWith("/") ? { headers: H } : { mode: "cors" });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        await c.put(key, new Response(buf, { headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/octet-stream" } }));
        sizes[key] = buf.byteLength;
      } else if (info.files.includes(key)) throw new Error("missing"); // the site was published again meanwhile
    }
    step();
  });
  // Every program file must be there, or the pages would not start.
  for (const f of info.files) if (!(await c.match(f))) throw new Error("network");

  for (const k of Object.keys(sizes)) if (!want.has(k)) delete sizes[k];
  const bytes = docBytes + Object.values(sizes).reduce((a, b) => a + b, 0);
  const meta: PackMeta = { rev: info.rev, build: info.build, locale, at: Date.now(), files: want.size, pages, bytes, docs: name };
  await c.put(SIZES, json(sizes));
  await c.put(META, json(meta));
  // The old set goes away only now.
  for (const k of await caches.keys()) if (k.startsWith(DOCS) && k !== name) await caches.delete(k);
  for (const q of await c.keys()) { const u = new URL(q.url), k = u.origin === location.origin ? u.pathname + u.search : q.url; if (!want.has(k) && k !== META && k !== SIZES) await c.delete(q); }
  say({ state: "idle", done, total });
  return meta;
}

export async function dropPack() {
  if (!packable()) return;
  for (const k of await caches.keys()) if (k === PACK || k.startsWith(DOCS)) await caches.delete(k);
  say({ state: "idle", done: 0, total: 0 });
}
