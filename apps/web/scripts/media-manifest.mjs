// Lists the images bundled in public/media so the dashboard's library can offer them.
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../public/media", import.meta.url).pathname;
const out = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(jpe?g|png|webp|avif)$/i.test(f)) out.push(p.slice(root.length - "/media".length));
  }
};
walk(root);
out.sort();
writeFileSync(new URL("../src/lib/bundled-media.json", import.meta.url), JSON.stringify(out));
console.log(`media manifest: ${out.length} images`);
