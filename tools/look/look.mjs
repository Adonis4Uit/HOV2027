// The guardian of the look (idea E24). Once a week a real browser opens the pages of the live site on a phone and on a computer,
// looks for things that are out of place and compares every page with the picture of the week before.
// Run by .github/workflows/look.yml. OUT = folder of the branch «look-guard» (report.json and the pictures).
// The branch holds only the latest week. The dashboard reads it: Admin › Today › The look.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";

const SITE = process.env.SITE || "https://houseofvenus.pl", OUT = process.env.OUT || "look-out", ONLY = process.env.ONLY?.split(",");
const SOME = ["", "/shop", "/tarot", "/matrix", "/numerology", "/calculators", "/astrology", "/readings", "/account"];
const ALL = [...SOME, "/venus", "/horoscope", "/today", "/reports", "/journal", "/looks", "/atelier", "/gifts", "/scanner", "/care", "/help", "/about", "/legal", "/extra", "/salon", "/whats-new", "/venus-quiz", "/wardrobe", "/documents"];
const PAGES = [...ALL.map((p) => `/pl${p}`), ...SOME.map((p) => `/it${p}`), ...SOME.slice(0, 5).map((p) => `/en${p}`)].filter((p) => !ONLY || ONLY.includes(p));
const SIZES = [[390, 844], [1280, 800]], TALL = 6000;

/** Runs in the page: what a careful eye would notice. */
const inspect = () => {
  const out = [], add = (k, e, x = "") => { if (out.filter((x) => x.k === k).length < 5) out.push({ k, t: ((e?.innerText || e?.alt || e?.getAttribute?.("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 80) + (x ? ` ${x}` : "")).trim() }); };
  const W = document.documentElement.clientWidth, seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && r.width > 1 && r.height > 1 && (e.checkVisibility ? e.checkVisibility({ checkOpacity: true }) : true); };
  // Something in a box that scrolls or cuts on purpose is not «outside the page».
  const kept = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(s.overflowX) || s.position === "fixed") return true; } return getComputedStyle(e).position === "fixed"; };
  if (document.documentElement.scrollWidth > W + 2) { const e = [...document.body.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().right > W + 2 && seen(x) && !kept(x)).pop(); add("wide", e, `+${document.documentElement.scrollWidth - W}px`); }
  // The words themselves, not the box: a decoration that comes out of a button is not a cut text.
  const words = (e) => { let r = 0, w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode()); ) if (n.data.trim() && seen(n.parentElement)) { const g = document.createRange(); g.selectNodeContents(n); r = Math.max(r, g.getBoundingClientRect().right); } return r; };
  for (const e of document.querySelectorAll("button, a[class*=rounded], [role=tab], summary, h1, h2, h3")) {
    if (!seen(e) || !e.innerText?.trim() || kept(e)) continue; const s = getComputedStyle(e), head = /^H\d/.test(e.tagName);
    if (s.textOverflow === "ellipsis" || /auto|scroll/.test(s.overflowX) || s.display === "inline" || e.querySelector("[class*=truncate], [class*=absolute]")) continue;
    if (words(e) > (head ? W : e.getBoundingClientRect().right) + 2) add("cut", e);
  }
  for (const e of document.querySelectorAll("p, li, h1, h2, h3, h4, span, td, dd")) {
    if (e.children.length > 3 || !seen(e)) continue; const n = (e.innerText || "").trim().length, r = e.getBoundingClientRect(), lh = parseFloat(getComputedStyle(e).lineHeight) || 20;
    if (n > 30 && r.width < 80 && r.height > lh * 5 && !/vertical/.test(getComputedStyle(e).writingMode)) add("thin", e, `${Math.round(r.width)}px`);
  }
  for (const e of document.images) if (e.complete && !e.naturalWidth && e.currentSrc && seen(e)) { const u = new URL(e.currentSrc, location.href), n = (u.searchParams.get("url") ?? u.pathname).split("?")[0].slice(-60); if (!out.some((x) => x.k === "picture" && x.t.endsWith(n))) add("picture", e, n); }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode()); ) { const v = n.data.trim(); if (/^[A-Z][A-Za-z]+(\.[A-Za-z0-9_]+)+$/.test(v) && !/^(House|Venus)/.test(v) && n.parentElement && !n.parentElement.closest("script,style,code,noscript") && seen(n.parentElement)) add("key", n.parentElement); }
  return out;
};
/** How much of the page is different: mean of small blocks, 0–100. */
const LW = 48, LH = (h, w) => Math.max(1, Math.round((h / w) * LW));
async function differ(a, b) {
  const [ma, mb] = await Promise.all([sharp(a).metadata(), sharp(b).metadata()]), h = Math.min(LH(ma.height, ma.width), LH(mb.height, mb.width));
  const small = async (x, m) => sharp(await sharp(x).resize(LW, LH(m.height, m.width), { fit: "fill" }).toBuffer()).extract({ left: 0, top: 0, width: LW, height: h }).removeAlpha().raw().toBuffer();
  const [x, y] = [await small(a, ma), await small(b, mb)]; let n = 0;
  for (let i = 0; i < LW * h; i++) if (Math.abs(x[i * 3] - y[i * 3]) + Math.abs(x[i * 3 + 1] - y[i * 3 + 1]) + Math.abs(x[i * 3 + 2] - y[i * 3 + 2]) > 70) n++;
  return Math.round((n / (LW * h)) * 100);
}
const PAUSE = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}video,canvas{visibility:hidden!important}html{scroll-behavior:auto!important}";

await mkdir(OUT, { recursive: true });
const before = await readFile(`${OUT}/report.json`, "utf8").then(JSON.parse).catch(() => null), had = new Map((before?.pages ?? []).map((x) => [`${x.p}@${x.w}`, x]));
// A 404 is right for a page switched off in the dashboard: not in the sitemap and already closed the week before.
const listed = new Set([...(await fetch(`${SITE}/sitemap.xml`).then((r) => r.text()).catch(() => "")).matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1].replace(/\/$/, "")));
const browser = await chromium.launch(), pages = [], keep = new Set(["report.json", "README.md", ".git"]);
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: "reduce", colorScheme: "light", locale: "pl-PL", timezoneId: "Europe/Warsaw" });
  await ctx.addInitScript(() => { for (const k of ["hov-intro", "hov-open-app", "hov-open-site"]) try { sessionStorage.setItem(k, "1"); } catch {} });
  for (const p of PAGES) {
    const id = `${p}@${w}`, file = `${p.slice(1).replace(/\W+/g, "-") || "home"}-${w}`, page = await ctx.newPage(), errs = [], row = { p, w, problems: [], change: null };
    page.on("pageerror", (e) => { if (errs.length < 3) errs.push(String(e.message).slice(0, 120)); });
    try {
      const r = await page.goto(SITE + p, { waitUntil: "load", timeout: 60000 });
      if (r?.status() === 404 && !listed.has(p) && !had.get(id)?.img) row.off = true; else if (!r || r.status() >= 400) row.problems.push({ k: "status", t: String(r?.status() ?? "?") });
      else {
        await page.addStyleTag({ content: PAUSE }); await page.waitForTimeout(1800);
        // Pictures and blocks that appear while scrolling must be there.
        await page.evaluate(async (t) => { for (let y = 0; y < Math.min(document.body.scrollHeight, t); y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); }, TALL); await page.waitForTimeout(900);
        row.problems.push(...await page.evaluate(inspect)); row.h = await page.evaluate(() => document.documentElement.scrollHeight);
        const full = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: w, height: Math.min(row.h, TALL) }, type: "png" }), pic = await sharp(full).resize({ width: w > 700 ? 900 : 390 }).jpeg({ quality: 62 }).toBuffer();
        const old = had.get(id), was = old?.img ? await readFile(`${OUT}/${old.img}`).catch(() => null) : null;
        if (was) { row.change = await differ(was, pic); if (row.change >= 15) { row.old = `${file}.before.jpg`; await writeFile(`${OUT}/${row.old}`, was); keep.add(row.old); } }
        row.img = `${file}.jpg`; await writeFile(`${OUT}/${row.img}`, pic); keep.add(row.img);
      }
    } catch (e) { row.problems.push({ k: "status", t: String(e.message ?? e).split("\n")[0].slice(0, 120) }); }
    for (const t of errs) row.problems.push({ k: "error", t });
    pages.push(row); console.log(id, row.change ?? "new", JSON.stringify(row.problems)); await page.close();
  }
  await ctx.close();
}
await browser.close();
for (const f of await readdir(OUT)) if (!keep.has(f)) await rm(`${OUT}/${f}`, { force: true });
await writeFile(`${OUT}/report.json`, JSON.stringify({ v: 1, at: new Date().toISOString(), before: before?.at ?? null, site: SITE, pages }));
await writeFile(`${OUT}/README.md`, "The latest week of the guardian of the look (tools/look/look.mjs). Written by GitHub Actions, never merged into main.\n");
console.log("pages", pages.length, "with something to look at", pages.filter((x) => x.problems.length).length, "changed", pages.filter((x) => (x.change ?? 0) >= 15).length);
