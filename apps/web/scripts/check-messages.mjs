// Every text asked with a fixed name — t("a.b") — must exist in the three languages, as a text and not as a group.
// Run before a push: node scripts/check-messages.mjs (it found «Together.kind», overwritten by another feature, 24/12/2026).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const root = new URL("..", import.meta.url).pathname, L = ["pl", "en", "it"], M = Object.fromEntries(L.map((l) => [l, JSON.parse(readFileSync(join(root, "messages", `${l}.json`), "utf8"))]));
const at = (o, path) => path.split(".").reduce((x, k) => (x && typeof x === "object" ? x[k] : undefined), o);
const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
let bad = 0, seen = 0;
for (const f of files(join(root, "src"))) {
  const s = readFileSync(f, "utf8"), ns = new Map();
  const put = (v, n) => { if (!ns.has(v)) ns.set(v, new Set()); ns.get(v).add(n); };
  for (const m of s.matchAll(/\b(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?:"([\w.]+)"|\{[^}]*namespace:\s*"([\w.]+)"[^}]*\})\s*\)/g)) put(m[1], m[2] ?? m[3]);
  // const [t, x, ts] = await Promise.all([getTranslations("A"), other(), getTranslations("B")])
  for (const m of s.matchAll(/const \[([^=;]+?)\]\s*=\s*await Promise\.all\(\[/g)) {
    const cut = (text, from, end) => { const out = []; let depth = 0, cur = ""; for (let i = from; i < text.length; i++) { const c = text[i]; if (!depth && c === end) break; if ("([{".includes(c)) depth++; if (")]}".includes(c)) depth--; if (!depth && c === ",") { out.push(cur); cur = ""; } else cur += c; } return [...out, cur].map((x) => x.trim()); };
    const names = cut(m[1] + "]", 0, "]"), vals = cut(s, m.index + m[0].length, "]");
    vals.forEach((v, i) => { const g = v.match(/^getTranslations\(\s*(?:"([\w.]+)"|\{[^}]*namespace:\s*"([\w.]+)")/); if (g && /^\w+$/.test(names[i] ?? "")) put(names[i], g[1] ?? g[2]); });
  }
  // A name chosen while the page runs cannot be checked here.
  for (const m of s.matchAll(/\b(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?!"|\{[^}]*namespace:\s*")/g)) ns.delete(m[1]);
  for (const [v, set] of ns) for (const m of s.matchAll(new RegExp(`(?<![\\w.$])${v}(?:\\.(?:rich|markup))?\\(\\s*"([\\w.-]+)"`, "g"))) {
    seen++;
    // t("a") with nothing else, for a text that has {places} to fill: the page would show the name of the text.
    if (set.size === 1 && s[m.index + m[0].length] === ")" && !/^(?:rich|markup)/.test(m[0].slice(v.length + 1)) && /\{\w+[,}]/.test(String(at(M.en, `${[...set][0]}.${m[1]}`)))) { bad++; console.log(`${f.slice(root.length)}: ${[...set][0]}.${m[1]} needs its values`); }
    for (const l of L) if (![...set].some((n) => typeof at(M[l], `${n}.${m[1]}`) === "string")) { bad++; console.log(`${f.slice(root.length)}: ${[...set].join("|")}.${m[1]} (${l})`); }
  }
}
// The tools of the app: the name is built while the page runs («more.x» needs a title .t and a line .s).
for (const m of readFileSync(join(root, "src/lib/app-catalog.ts"), "utf8").matchAll(/\bt: "more\.(\w+)"/g)) for (const k of ["t", "s"]) { seen++; for (const l of L) if (typeof at(M[l], `Extras.app.more.${m[1]}.${k}`) !== "string") { bad++; console.log(`app-catalog: Extras.app.more.${m[1]}.${k} (${l})`); } }
console.log(`check-messages: ${seen} texts, ${bad} missing`);
process.exit(bad ? 1 : 0);
