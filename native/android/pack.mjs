// The first copy of the HOV APP inside the APK (android/app/src/main/assets/pack), so the app opens without internet
// also the very first time. Made at build time from the live site, in the three languages; the newer copies come from
// the site by themselves (apps/web/src/lib/offline/pack.ts). A site that does not answer never stops the build: the
// APK is then made without it and works as before.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SITE = process.env.HOV_SITE || "https://houseofvenus.pl";
const OUT = join(import.meta.dirname, "android/app/src/main/assets/pack");
const LANGS = ["pl", "en", "it"];
const H = { "x-hov-pack": "1", "user-agent": "HOVApp build" };
const own = (u) => u.replace(/^https:\/\/(?:www\.)?houseofvenus\.pl(?=\/)/, "").split("#")[0];
const light = (u) => /\.(webp|png|jpe?g|avif)$/i.test(u) && !/^\/(brand|payments)\/|^\/media\/(tabs|textures)\//.test(u);
const keyOf = (u) => (light(own(u)) ? `/__img?u=${encodeURIComponent(own(u))}` : own(u));
const addressOf = (u) => (light(own(u)) ? `/_next/image?url=${encodeURIComponent(u.split("#")[0])}&w=640&q=75` : own(u));
const TYPES = { js: "text/javascript", css: "text/css", woff2: "font/woff2", webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", avif: "image/avif", glb: "model/gltf-binary" };

function picturesOf(html) {
  const t = html.replace(/\\"/g, '"').replace(/\\u0026|&amp;/g, "&");
  const out = new Set();
  for (const m of t.matchAll(/\/_next\/image\?url=([^&"\s]+)/g)) { try { out.add(decodeURIComponent(m[1])); } catch { /* not an address */ } }
  for (const m of t.matchAll(/["'(=,\s](\/(?:media|brand|payments|gen)\/[\w\-./%]+\.(?:webp|png|jpe?g|svg|avif))/g)) out.add(m[1]);
  for (const m of t.matchAll(/https:\/\/(?:www\.)?houseofvenus\.pl\/(?:gen|files|media)\/[^"'\s\\)<>]+?\.(?:webp|png|jpe?g|avif)/g)) out.add(m[0]);
  for (const m of t.matchAll(/https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/[^"'\s\\)<>]+?\.(?:webp|png|jpe?g|avif)/g)) out.add(m[0]);
  return [...out];
}
async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(path.startsWith("/") ? SITE + path : path, { headers: H, redirect: "manual", signal: AbortSignal.timeout(60_000) });
      if (r.status < 500 && r.status !== 429) return r;
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, i * 3000));
    }
  }
}
async function each(list, many, work) {
  let i = 0;
  await Promise.all(Array.from({ length: many }, async () => { while (i < list.length) await work(list[i++]); }));
}

rmSync(OUT, { recursive: true, force: true });
try {
  mkdirSync(join(OUT, "d"), { recursive: true });
  mkdirSync(join(OUT, "f"), { recursive: true });
  const index = { rev: {}, docs: {}, files: {} }, want = new Map();
  let n = 0, bytes = 0;
  const wish = (u) => want.set(keyOf(u), addressOf(u));
  for (const l of LANGS) {
    const info = await (await get(`/api/hovapp/pack?l=${l}`)).json();
    if (info.off || !info.files?.length) throw new Error("the site has no copy to give");
    index.rev[l] = info.rev;
    info.files.forEach((u) => want.set(u, u));
    info.pics.forEach(wish);
    await each(info.docs, 3, async (u) => {
      const r = await get(u);
      if (r.status !== 200) return;
      const html = await r.text(), f = `d/${n++}.html`;
      writeFileSync(join(OUT, f), html);
      index.docs[u] = f;
      picturesOf(html).forEach(wish);
    });
  }
  let k = 0;
  const must = new Set([...want.keys()].filter((x) => x.startsWith("/_next/static/chunks/")));
  await each([...want], 5, async ([key, address]) => {
    const r = await get(address).catch(() => null);
    if (!r || r.status !== 200) { if (must.has(key)) throw new Error(`missing ${key}`); return; }
    const buf = Buffer.from(await r.arrayBuffer());
    const ext = (key.match(/\.([a-z0-9]+)$/i)?.[1] ?? "bin").toLowerCase(), f = `f/${k++}.${key.startsWith("/__img") ? "img" : ext}`;
    writeFileSync(join(OUT, f), buf);
    index.files[key] = [f, (r.headers.get("content-type") ?? "").split(";")[0] || TYPES[ext] || "application/octet-stream"];
    bytes += buf.length;
  });
  writeFileSync(join(OUT, "index.json"), JSON.stringify(index));
  console.log(`pack: ${Object.keys(index.docs).length} pages, ${Object.keys(index.files).length} files, ${(bytes / 1e6).toFixed(1)} MB`);
} catch (e) {
  rmSync(OUT, { recursive: true, force: true });
  console.log(`::warning title=Copy inside the APK::not made (${e instanceof Error ? e.message : e}); the app will need the internet the first time`);
}
