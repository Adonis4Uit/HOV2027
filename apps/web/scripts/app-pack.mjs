// The program files of the HOV APP (JavaScript, styles, fonts), listed after `next build` for the copy that works
// without internet. Written to public/app-pack.json (not in git), read by /api/hovapp/pack.
// From the client manifests of every /hovapp page, then every file those files load later (lazy parts included).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const app = join(import.meta.dirname, "..");
const next = join(app, ".next");
const FILE = /static\/(?:chunks|media)\/[\w\-.~%/]+\.(?:js|css|woff2)/g;
const files = new Set();
const add = (text) => { const more = []; for (const m of text.match(FILE) ?? []) if (!files.has(m)) { files.add(m); more.push(m); } return more; };

const manifests = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name);
  if (e.isDirectory()) return e.name === "admin" ? [] : manifests(p);
  return e.name.endsWith("_client-reference-manifest.js") ? [p] : [];
});
let todo = [];
try {
  for (const f of manifests(join(next, "server/app/[locale]/hovapp"))) {
    const g = {};
    vm.runInNewContext(readFileSync(f, "utf8"), Object.assign(g, { globalThis: g, self: g }));
    todo.push(...add(JSON.stringify(g.__RSC_MANIFEST ?? g)));
  }
  const b = JSON.parse(readFileSync(join(next, "build-manifest.json"), "utf8"));
  todo.push(...add(JSON.stringify([b.rootMainFiles, b.polyfillFiles, b.lowPriorityFiles])));
  while (todo.length) {
    const f = todo.pop(), p = join(next, f);
    if (!existsSync(p) || !/\.(js|css)$/.test(f)) continue;
    const text = readFileSync(p, "utf8");
    todo.push(...add(text));
    if (f.endsWith(".css")) todo.push(...add((text.match(/\.\.\/media\/[\w\-.~%]+/g) ?? []).map((x) => x.replace("../", "static/")).join(" ")));
  }
  // Pictures the program carries (the house deck, the emblems): the phone keeps their light version.
  const pics = new Set();
  for (const f of files) if (/\.(js|css)$/.test(f) && existsSync(join(next, f))) for (const m of readFileSync(join(next, f), "utf8").match(/static\/media\/[\w\-.~%]+\.(?:jpe?g|png|webp|avif)/g) ?? []) if (existsSync(join(next, m))) pics.add(`/_next/${m}`);
  const list = [...files].filter((f) => existsSync(join(next, f))).sort();
  const bytes = list.reduce((n, f) => n + statSync(join(next, f)).size, 0);
  const id = readFileSync(join(next, "BUILD_ID"), "utf8").trim();
  writeFileSync(join(app, "public/app-pack.json"), JSON.stringify({ id, bytes, files: list.map((f) => `/_next/${f}`), pics: [...pics].sort() }));
  console.log(`app-pack: ${list.length} files, ${pics.size} pictures, ${(bytes / 1e6).toFixed(1)} MB`);
} catch (e) {
  // Never stop a publication for this: without the list the app only keeps the files its pages name.
  console.log("app-pack: skipped,", e instanceof Error ? e.message : e);
}
