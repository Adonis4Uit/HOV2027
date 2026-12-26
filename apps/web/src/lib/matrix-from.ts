/**
 * F31 (26/12): where a number of the Matrix comes from. Every point is a sum; here is which points go into it, in the order one would work it out by hand.
 * Same rules as lib/matrix-pro.ts (checked against it for every point by scripts/check-matrix.ts). Pure, in the browser.
 */
import { matrixSchool, type ProKey, type ProMatrix } from "./matrix-pro";

export type Source = ProKey | "day" | "month" | "year";
export type FromStep = { k: ProKey; from: { k: Source; n: number }[]; sum: number; n: number };
const FIX: Partial<Record<ProKey, ProKey[]>> = {
  D: ["A", "B", "C"], E: ["A", "B", "C", "D"], F: ["A", "B"], G: ["B", "C"], H: ["C", "D"], I: ["D", "A"], family: ["F", "G", "H", "I"], common: ["E", "family"],
  balance: ["C2", "D2"], money: ["C2", "balance"], love: ["D2", "balance"], sky: ["B", "D"], earth: ["A", "C"], personal: ["sky", "earth"], male: ["F", "H"], female: ["G", "I"],
  social: ["male", "female"], spiritual: ["personal", "social"], planetary: ["social", "spiritual"],
};
/** The points a point is the sum of; empty for the three that come straight from the date. */
export function partsOf(k: ProKey): ProKey[] {
  if (FIX[k]) return FIX[k]!;
  const m = /^([A-I])([123])$/.exec(k); if (!m) return [];
  const x = m[1] as ProKey, two = `${x}2` as ProKey;
  return m[2] === "2" ? [x, "FGHI".includes(x) && matrixSchool() === "family" ? "family" : "E"] : m[2] === "1" ? [x, two] : [two, "E"];
}
/** How a sum becomes a number up to 22: 25 → 7, and the digits in between. */
export function down(sum: number): number[] { const out = [sum]; while (out[out.length - 1]! > 22) out.push(String(out[out.length - 1]).split("").reduce((s, d) => s + Number(d), 0)); return out; }

const BASE = new Set<ProKey>(["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
/** The whole way to one point: first the small points it needs, then the point itself. The nine large ones are taken as known. */
export function wayTo(m: ProMatrix, k: ProKey, date?: string): FromStep[] {
  if (k === "A" || k === "B" || k === "C") {
    if (!date) return [];
    const [y, mo, d] = date.split("-") as [string, string, string], from = k === "A" ? [{ k: "day" as const, n: Number(d) }] : k === "B" ? [{ k: "month" as const, n: Number(mo) }] : y.split("").map((c) => ({ k: "year" as const, n: Number(c) }));
    return [{ k, from, sum: from.reduce((s, x) => s + x.n, 0), n: m[k] }];
  }
  const out: FromStep[] = [], seen = new Set<ProKey>();
  const go = (p: ProKey) => { if (seen.has(p)) return; seen.add(p); const ps = partsOf(p); for (const q of ps) if (!BASE.has(q)) go(q); out.push({ k: p, from: ps.map((q) => ({ k: q, n: m[q] })), sum: ps.reduce((s, q) => s + m[q], 0), n: m[p] }); };
  go(k);
  return out;
}
/** The points to light on the drawing. */
export const litFor = (k: ProKey): ProKey[] => partsOf(k);
