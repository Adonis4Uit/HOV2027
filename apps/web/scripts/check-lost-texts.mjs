// Texts that were there at the last commit and are gone now, but whose group is still asked for by the code: a new group given the name of an old one
// would silently take its place (26/12: «Signs» of the cards over the names of the 12 signs). Run by hand and before every push.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
const old = JSON.parse(execSync("git show HEAD:./messages/pl.json", { maxBuffer: 1e8 }).toString()), now = JSON.parse(readFileSync("messages/pl.json", "utf8")), lost = [];
const walk = (a, b, p) => { for (const k in a) { if (!(k in b)) lost.push(p + k); else if (a[k] && typeof a[k] === "object") { if (b[k] && typeof b[k] === "object") walk(a[k], b[k], `${p}${k}.`); else lost.push(p + k); } } };
walk(old, now, "");
const bad = lost.filter((k) => { const g = k.split(".")[0]; try { return execSync(`grep -rlE "Translations\\(\\"${g}[\\".]" src --include=*.ts --include=*.tsx | head -1`).toString().trim(); } catch { return false; } });
console.log(bad.length ? `LOST TEXTS (${bad.length}) still asked for by the code: ${bad.slice(0, 12).join(", ")}${bad.length > 12 ? "…" : ""}` : "lost texts: none");
if (bad.length) process.exitCode = 1;
