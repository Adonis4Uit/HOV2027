// Index for Admin › Content › «Search everywhere»: which page shows each group of texts, and every sentence written inside
// the code in three languages (dashboard, tools, news…) with the page that shows it. Runs before every build and writes
// src/lib/text-index.json (not in the repository; by hand: `node scripts/text-index.mjs`).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import ts from "typescript";

const src = join(import.meta.dirname, "../src"), app = join(src, "app/[locale]");
const files = [];
const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) files.push(p); } };
walk(src);
const resolve = (from, to) => { const b = to.startsWith("@/") ? join(src, to.slice(2)) : to.startsWith(".") ? join(dirname(from), to) : null; if (!b) return null; for (const x of [b, `${b}.tsx`, `${b}.ts`, join(b, "index.ts"), join(b, "index.tsx")]) if (existsSync(x) && statSync(x).isFile()) return x; return null; };
const info = new Map();
for (const f of files) {
  const s = readFileSync(f, "utf8"), imp = new Set(), ns = new Set();
  for (const m of s.matchAll(/(?:from\s+|import\()\s*["']([^"']+)["']/g)) { const r = resolve(f, m[1]); if (r) imp.add(r); }
  for (const m of s.matchAll(/(?:useTranslations|getTranslations)\(\s*["'`]([\w.]+)["'`]/g)) ns.add(m[1].split(".")[0]);
  for (const m of s.matchAll(/namespace:\s*["'`]([\w.]+)["'`]/g)) ns.add(m[1].split(".")[0]);
  info.set(f, { s, imp: [...imp], ns: [...ns] });
}
const routeOf = (f) => "/" + relative(app, dirname(f)).split("/").filter((x) => x && !/^\(.*\)$/.test(x)).join("/");
const reach = (f) => { const seen = new Set([f]), q = [f]; while (q.length) for (const n of info.get(q.pop())?.imp ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); } return seen; };
const pages = files.filter((f) => f.startsWith(app) && f.endsWith("/page.tsx")).map((f) => [routeOf(f), reach(f)]);
// What the layouts draw (header, footer, menus) is on every page.
const frame = { site: reach(join(app, "(site)/layout.tsx")), admin: reach(join(app, "admin/layout.tsx")) };
const nsPages = {}, filePages = new Map();
const short = (a) => [...a].sort((x, y) => x.split("/").length - y.split("/").length || x.length - y.length).slice(0, 8);
for (const [r, set] of pages) for (const f of set) {
  (filePages.get(f) ?? filePages.set(f, new Set()).get(f)).add(r);
  for (const n of info.get(f)?.ns ?? []) (nsPages[n] ??= new Set()).add(r);
}
for (const f of frame.site) for (const n of info.get(f)?.ns ?? []) (nsPages[n] ??= new Set()).add("*");

const L = ["pl", "en", "it"], hard = [], used = [], idx = new Map();
const text = (n) => (ts.isStringLiteralLike(n) ? n.text : ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((x) => `…${x.literal.text}`).join("") : null);
for (const f of files) {
  const { s } = info.get(f);
  if (!/\b(pl|en|it)\b\s*[:=]|\bl\(|\bt\(/.test(s) || /pdf-fonts|legal-docs/.test(f)) continue;
  const sf = ts.createSourceFile(f, s, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const put = (t, lang) => { const v = t.replace(/\s+/g, " ").trim(); if (v.length < 3 || !/\p{L}{2}/u.test(v) || /^[a-z0-9_./#:-]+$/.test(v)) return; if (!idx.has(f)) { idx.set(f, used.length); used.push([relative(src, f), short(filePages.get(f) ?? []), frame.site.has(f) ? "site" : frame.admin.has(f) ? "admin" : ""]); } hard.push([v, L.indexOf(lang), idx.get(f)]); };
  const visit = (n, lang) => {
    let k = lang;
    if (ts.isPropertyAssignment(n) && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name)) && L.includes(n.name.text)) k = n.name.text;
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && /^(PL|EN|IT)$/.test(n.name.text)) k = n.name.text.toLowerCase();
    if (ts.isCallExpression(n) && n.arguments.length >= 3) { const a = n.arguments, i = a.length >= 4 && text(a[1]) !== null && !text(a[0])?.includes(" ") && /^#|^[a-z]/.test(text(a[0]) ?? "") ? 1 : 0; const v = [a[i], a[i + 1], a[i + 2]].map((x) => x && text(x)); if (v.every((x) => typeof x === "string") && ts.isIdentifier(n.expression) && n.expression.text.length <= 2) { v.forEach((x, j) => put(x, L[j])); return; } }
    if (k && !ts.isPropertyAssignment(n)) { const v = text(n); if (v !== null) { put(v, k); return; } }
    ts.forEachChild(n, (x) => { if (ts.isPropertyAssignment(n) && x === n.name) return; visit(x, k); });
  };
  visit(sf, null);
}
const seen = new Set(), out = hard.filter((h) => { const k = h.join("\u0001"); return seen.has(k) ? false : seen.add(k); });
writeFileSync(join(src, "lib/text-index.json"), JSON.stringify({ ns: Object.fromEntries(Object.entries(nsPages).map(([k, v]) => [k, v.has("*") ? ["*"] : short(v)])), files: used, hard: out }));
console.log(`text-index: ${Object.keys(nsPages).length} groups, ${out.length} sentences in ${used.length} files`);
