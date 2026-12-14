// Next's standalone server does not include static assets or public/: copy them in
// so `node .next/standalone/apps/web/server.js` serves the full site on its own.
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

const app = join(import.meta.dirname, "..");
const target = join(app, ".next/standalone/apps/web");
if (!existsSync(target)) {
  console.log("standalone-assets: no standalone build, nothing to copy");
  process.exit(0);
}
cpSync(join(app, ".next/static"), join(target, ".next/static"), { recursive: true });
cpSync(join(app, "public"), join(target, "public"), { recursive: true });
console.log("standalone-assets: copied .next/static and public into the standalone server");
