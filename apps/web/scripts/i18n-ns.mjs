// Which groups of texts the browser needs: the ones read with useTranslations. The others stay on the server.
// Runs before every build (and by hand: `node scripts/i18n-ns.mjs`) and writes src/lib/i18n-ns.json.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const src = join(import.meta.dirname, "../src");
const ns = new Set();
const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) {
  const p = join(dir, e.name);
  if (e.isDirectory()) walk(p);
  else if (/\.tsx?$/.test(e.name)) {
    const s = readFileSync(p, "utf8");
    // A name worked out while running cannot be read here: then every group is sent, and nothing is ever missing.
    for (const m of s.matchAll(/\buseTranslations\(\s*([^)]?)([A-Za-z0-9_]*)/g)) ns.add(/["'`]/.test(m[1]) && m[2] ? m[2] : "*");
    if (/\buseMessages\(\)/.test(s)) for (const m of s.matchAll(/useMessages\(\) as unknown as \{ ([A-Za-z0-9_]+):/g)) ns.add(m[1]);
  }
} };
walk(src);
writeFileSync(join(src, "lib/i18n-ns.json"), `${JSON.stringify([...ns].sort())}\n`);
console.log(`i18n-ns: ${ns.has("*") ? "all the texts" : `${ns.size} groups`} for the browser`);
