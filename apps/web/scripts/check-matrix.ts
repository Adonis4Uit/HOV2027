/**
 * Checks the Destiny Matrix: npx tsx --tsconfig tsconfig.json scripts/check-matrix.ts
 * 1. 30.04.1978, every number read on matrix-destiny.com (24/12/2026): 32 points and the 64 numbers of the ages;
 * 2. the short matrix (numerology.ts) and the full one (matrix-pro.ts) agree on every day from 1930 to 2030.
 */
import { ageLine, matrixPro, setMatrixSchool, yearOf } from "../src/lib/matrix-pro";
import { destinyMatrix, yearArcanum } from "../src/lib/numerology";
import { down, wayTo } from "../src/lib/matrix-from";
import type { ProKey } from "../src/lib/matrix-pro";
setMatrixSchool(true);
const site = { A: 3, B: 4, C: 7, D: 14, E: 10, family: 11, common: 21, A1: 16, A2: 13, A3: 5, B1: 18, B2: 14, B3: 6, C1: 6, C2: 17, D1: 20, D2: 6, F: 7, G: 11, H: 21, I: 17, F1: 7, F2: 18, G1: 6, G2: 22, H1: 8, H2: 5, I1: 9, I2: 10, balance: 5, money: 22, love: 11 };
const ages = "3 16 13 5 10 9 17 6 7 7 18 11 11 8 15 19 4 5 19 7 15 5 8 19 11 22 11 11 18 7 7 14 7 6 17 9 10 14 4 7 21 5 11 19 8 3 22 9 14 5 18 22 4 7 21 11 17 9 10 3 20 7 5 8";
const m = matrixPro("1978-04-30") as Record<string, number>;
const bad = Object.entries(site).filter(([k, v]) => m[k] !== v).map(([k, v]) => `${k} ${v}/${m[k]}`);
if (ageLine(m as never).map((x) => x.n).join(" ") !== ages) bad.push("ages");
const pairs = { personality: "A", talent: "B", material: "C", karmic: "D", core: "E", fatherAncestry: "F", motherAncestry: "G", fatherKarma: "H", motherKarma: "I", love: "love", money: "money", sky: "sky", earth: "earth", personal: "personal", male: "male", female: "female", social: "social", spiritual: "spiritual" } as const;
let days = 0, off = 0;
for (let t = Date.UTC(1930, 0, 1); t < Date.UTC(2030, 0, 1); t += 864e5) {
  const d = new Date(t).toISOString().slice(0, 10), a = matrixPro(d), b = destinyMatrix(d);
  days++;
  if (Object.entries(pairs).some(([k, p]) => b[k as keyof typeof b] !== a[p]) || yearOf(d, 2027) !== yearArcanum(d, 2027)) off++;
}
for (const k of Object.keys(m) as ProKey[]) { const w = wayTo(m as never, k, "1978-04-30").at(-1)!; if (down(w.sum).at(-1) !== m[k]) bad.push(`way ${k}`); }
console.log(bad.length ? `DIFFERENT: ${bad.join(" · ")}` : `30.04.1978: ${Object.keys(site).length} points and 64 ages equal`, `| ${days} days, ${off} different`);
if (bad.length || off) process.exit(1);
