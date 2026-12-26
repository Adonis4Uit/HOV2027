/** F34 (26/12): two roads, weighed on the Matrix. Every arcanum has three things it loves and one it cannot bear; a road is what it brings. Pure, in the browser. */
import type { ProKey, ProMatrix } from "./matrix-pro";

export const BRINGS = ["safe", "free", "money", "people", "make", "learn", "home", "rest", "seen"] as const;
export type Brings = (typeof BRINGS)[number];
export const TASTE: Record<number, { yes: [Brings, Brings, Brings]; no: Brings }> = {
  1: { yes: ["make", "free", "seen"], no: "rest" }, 2: { yes: ["rest", "learn", "safe"], no: "seen" }, 3: { yes: ["home", "make", "money"], no: "learn" }, 4: { yes: ["safe", "money", "seen"], no: "free" },
  5: { yes: ["learn", "people", "safe"], no: "free" }, 6: { yes: ["home", "people", "make"], no: "rest" }, 7: { yes: ["free", "seen", "money"], no: "rest" }, 8: { yes: ["safe", "learn", "money"], no: "free" },
  9: { yes: ["rest", "learn", "free"], no: "seen" }, 10: { yes: ["free", "money", "people"], no: "safe" }, 11: { yes: ["people", "make", "money"], no: "rest" }, 12: { yes: ["rest", "people", "learn"], no: "money" },
  13: { yes: ["free", "learn", "make"], no: "safe" }, 14: { yes: ["rest", "home", "people"], no: "seen" }, 15: { yes: ["money", "seen", "make"], no: "rest" }, 16: { yes: ["free", "make", "learn"], no: "safe" },
  17: { yes: ["make", "seen", "people"], no: "money" }, 18: { yes: ["make", "home", "rest"], no: "seen" }, 19: { yes: ["seen", "people", "home"], no: "rest" }, 20: { yes: ["home", "people", "learn"], no: "free" },
  21: { yes: ["free", "learn", "people"], no: "home" }, 22: { yes: ["free", "make", "learn"], no: "safe" },
};
/** The parts of a person that have a say; the centre and the first card count more. */
export const VOICES: [ProKey, number][] = [["E", 2], ["A", 1.5], ["B", 1], ["money", 1], ["love", 1], ["D", 1], ["F", 0.8], ["G", 0.8]];
export type Voice = { k: ProKey; n: number; w: number; for: 0 | 1 | 2; like: Brings | null; hate: Brings | null };
const like = (n: number, road: Brings[]) => TASTE[n]!.yes.reduce((s, b, i) => s + (road.includes(b) ? 1.2 - i * 0.2 : 0), 0) - (road.includes(TASTE[n]!.no) ? 1.1 : 0);
export function weigh(m: ProMatrix, one: Brings[], two: Brings[]) {
  const voices: Voice[] = VOICES.map(([k, w]) => {
    const n = m[k], a = like(n, one), b = like(n, two), side: 0 | 1 | 2 = Math.abs(a - b) < 0.15 ? 0 : a > b ? 1 : 2, mine = side === 2 ? two : one, other = side === 2 ? one : two;
    return { k, n, w, for: side, like: side ? (TASTE[n]!.yes.find((x) => mine.includes(x)) ?? null) : null, hate: side && other.includes(TASTE[n]!.no) ? TASTE[n]!.no : null };
  });
  const sum = (s: 1 | 2) => voices.filter((v) => v.for === s).reduce((x, v) => x + v.w, 0), a = sum(1), b = sum(2);
  return { voices, a, b, win: (Math.abs(a - b) < 0.6 ? 0 : a > b ? 1 : 2) as 0 | 1 | 2 };
}
