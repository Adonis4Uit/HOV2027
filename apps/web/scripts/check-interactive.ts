/** Admin › 3D and interactive: do the places written in lib/interactive.ts match the code? Run: npx tsx scripts/check-interactive.ts */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { INTERACTIVE } from "../src/lib/interactive";
import { pageOn, PLACES } from "../src/lib/places";

const src = new Map<string, string>();
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) src.set(p, readFileSync(p, "utf8")); } };
walk("src");
const find = (from: string, imp: string) => { const b = imp.startsWith("@/") ? `src/${imp.slice(2)}` : imp.startsWith(".") ? normalize(join(dirname(from), imp)) : null; return b && ["", ".tsx", ".ts", "/index.tsx", "/index.ts"].map((e) => b + e).find((x) => src.has(x)); };
const links = new Map([...src].map(([f, s]) => [f, [...s.matchAll(/(?:from|import\()\s*"([^"]+)"/g)].map((m) => find(f, m[1]!)).filter((x): x is string => !!x && !x.startsWith("src/lib/"))]));
const reach = (p: string) => { const seen = new Set([p]), q = [p]; while (q.length) for (const n of links.get(q.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); } return seen; };
const fileOf = (r: string) => (r === "/account/[...]" ? "src/app/[locale]/(site)/account/layout.tsx" : `src/app/[locale]/${r.startsWith("/hovapp") ? r.slice(1) : `(site)${r === "/" ? "" : r}`}/page.tsx`);
let bad = 0;
const say = (x: string) => { bad++; console.log(x); };
const pages = new Map(PLACES.map((p) => { let f = fileOf(p.route); if (!existsSync(f)) f = f.replace(/\/[^/]+\/page\.tsx$/, "/[kind]/page.tsx"); if (!existsSync(f)) say(`no page for ${p.id}: ${f}`); return [p.id as string, reach(f)]; }));
for (const x of INTERACTIVE) {
  if (x.toggle.set !== "feature" || x.all) continue;
  const uses = [...src].filter(([f, s]) => !f.startsWith("src/lib/") && !f.includes("/admin") && new RegExp(`(\\.|useFeature\\("|\\bon\\(")${x.toggle.key}\\b`).test(s)).map(([f]) => f);
  for (const s of x.spots) {
    const r = pages.get(s.place)!, by = uses.filter((u) => r.has(u));
    // A whole page can hang on its switch (PAGE_SWITCH in lib/places.ts).
    const pl = PLACES.find((q) => q.id === s.place)!, whole = !pageOn((pl as { link?: string }).link ?? pl.route, { [x.toggle.key]: false });
    if (!by.length && !whole) say(`${x.id}: the switch is not read in ${s.place}`);
    const page = fileOf(PLACES.find((p) => p.id === s.place)!.route);
    if (by.length && by.every((u) => u === page) && !src.get(page)!.includes(`getSettings("${s.place}")`)) say(`${x.id}: ${s.place} does not ask getSettings("${s.place}")`);
    const hash = s.href.split("#")[1];
    if (hash && ![...r].some((f) => src.get(f)!.includes(`id="${hash}"`) || src.get(f)!.includes(`${hash}: [`) || src.get(f)!.includes(`id={"${hash}"}`))) say(`${x.id}: no #${hash} in ${s.place}`);
  }
  for (const [id, r] of pages) if (id !== "account-area" && uses.some((u) => r.has(u)) && !x.spots.some((s) => s.place === id)) console.log(`  (${x.id} may also be in ${id}: ${uses.filter((u) => r.has(u)).map((u) => u.split("/").slice(-2).join("/")).join(", ")})`);
}
console.log(`${INTERACTIVE.length} things, ${INTERACTIVE.reduce((a, x) => a + x.spots.length, 0)} places, ${bad} mistakes`);
process.exit(bad ? 1 : 0);
