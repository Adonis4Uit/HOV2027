// `next build` with a server-action key that stays the same from one publication to the next.
// Next makes a new random key at every build, so a page opened before a publication calls actions that no longer exist
// («Opening the page again»). On the hosting the builds live in <site>/hbuilds/…: a random key is created
// once in the home folder, ~/hov-files/.actions-key (outside the repository and every public folder, readable only by the
// owner) and used again.
// NEXT_SERVER_ACTIONS_ENCRYPTION_KEY in the environment wins; anywhere else the build is the ordinary one.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";

const env = { ...process.env };
if (!env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY && process.cwd().includes("/hbuilds/")) {
  try {
    const dir = join(process.env.HOV_HOME || userInfo().homedir, "hov-files");
    const file = join(dir, ".actions-key");
    if (existsSync(dir) && !existsSync(file)) writeFileSync(file, randomBytes(32).toString("base64"), { mode: 0o600, flag: "wx" });
    const key = existsSync(file) ? readFileSync(file, "utf8").trim() : "";
    if (Buffer.from(key, "base64").length === 32) env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY = key;
  } catch (e) {
    console.log("next-build: no lasting action key", e instanceof Error ? e.message : "");
  }
}
console.log(`next-build: action key ${env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY ? "lasting" : "of this build"}`);
// On the hosting the build steps aside for the live site («nice»): the visitors come first.
const gentle = process.cwd().includes("/hbuilds/") && existsSync("/usr/bin/nice");
const r = spawnSync(gentle ? "/usr/bin/nice" : "next", gentle ? ["-n", "15", "next", "build"] : ["build"], { stdio: "inherit", env, shell: process.platform === "win32" });
process.exit(r.status ?? 1);
