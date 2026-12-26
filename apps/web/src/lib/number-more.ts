/** N90 (26/12): the week in numbers (F39), numbers that repeat (F41), the four elements (F43), the years behind (F44), two people month by month (F46). Pure, in the browser. */
import type { Step } from "./number-deep";
import { letters, numerology, personalCycles, reduce } from "./numerology";

export const WEEK_AIMS = { ask: [8, 3, 2], sign: [4, 8, 1], rest: [7, 9, 2], out: [3, 5, 6] } as const;
export type WeekAim = keyof typeof WEEK_AIMS;
export type WeekDay = { d: Date; mine: number; all: number };
export function weekOf(birth: string, from: Date): WeekDay[] {
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12); return { d, mine: personalCycles(birth, d).day, all: reduce(reduce(d.getDate(), false) + reduce(d.getMonth() + 1, false) + reduce(d.getFullYear(), false), false) }; });
}
/** The best day of the seven for each thing: her own number counts more than the number of the day. */
export function bestDays(w: WeekDay[]): Record<WeekAim, number> {
  const pick = (aim: WeekAim) => { const g = WEEK_AIMS[aim] as readonly number[], v = (n: number, k: number) => (g.includes(n) ? (3 - g.indexOf(n)) * k : 0), s = w.map((x) => v(x.mine, 2) + v(x.all, 1)); return s.indexOf(Math.max(...s)); };
  return { ask: pick("ask"), sign: pick("sign"), rest: pick("rest"), out: pick("out") };
}

/** The digits that come back among the main numbers, with where they stand; masters count as their digit. The year passes, so it does not count. */
export function repeats(steps: Step[]): { n: number; at: Step["k"][] }[] {
  const m = new Map<number, Step["k"][]>(); for (const s of steps) if (s.k !== "year") { const n = reduce(s.n, false); m.set(n, [...(m.get(n) ?? []), s.k]); }
  return [...m].map(([n, at]) => ({ n, at })).filter((x) => x.at.length > 1).sort((a, b) => b.at.length - a.at.length || a.n - b.n);
}

export const ELEMENTS = ["fire", "earth", "air", "water"] as const;
export type Elem = (typeof ELEMENTS)[number];
/** Each number takes the element of its planet: Sun, Moon, Jupiter, Uranus, Mercury, Venus, Neptune, Saturn, Mars. */
export const NUMBER_ELEMENT: Record<number, Elem> = { 1: "fire", 2: "water", 3: "fire", 4: "air", 5: "air", 6: "earth", 7: "water", 8: "earth", 9: "fire" };
export const elemOfLon = (lon: number): Elem => ELEMENTS[Math.floor((((lon % 360) + 360) % 360) / 30) % 4]!;
/** How many of each; at the top the most frequent, and on equal terms the one asked for. */
export function tally(list: Elem[], prefer?: Elem) { const c = { fire: 0, earth: 0, air: 0, water: 0 }; for (const e of list) c[e]++; const top = [...ELEMENTS].sort((a, b) => c[b] - c[a] || (b === prefer ? 1 : 0) - (a === prefer ? 1 : 0))[0]!; return { c, top, total: list.length }; }

/** The personal year of any calendar year. */
export const yearNumber = (birth: string, y: number) => personalCycles(birth, new Date(y, 5, 15)).year;
/** The years of a life in rows of nine, each under its number; the first row begins where the birth falls. */
export function yearRows(birth: string, to: number): (number | null)[][] {
  const from = Number(birth.slice(0, 4)), out: (number | null)[][] = []; let row: (number | null)[] = Array(9).fill(null);
  for (let y = from; y <= to; y++) { const n = yearNumber(birth, y); if (n === 1 && row.some(Boolean)) { out.push(row); row = Array(9).fill(null); } row[n - 1] = y; }
  out.push(row); return out;
}

export type Tune = "same" | "friends" | "neutral" | "challenge" | "space";
const OUT = [1, 3, 5, 8], NEAR = [2, 4, 6], PULL = new Set(["1-2", "1-4", "1-8", "2-5", "4-5", "6-8", "3-4"]);
/** How two personal months go together: moving out, staying close or turning inward. */
export function tuneOf(a: number, b: number): Tune {
  if (a === b) return "same"; const k = [a, b].sort((x, y) => x - y).join("-"); if (PULL.has(k)) return "challenge";
  const x = [a, b].filter((n) => n === 7 || n === 9).length; if (x) return x === 2 || a === 7 || b === 7 ? "space" : [a, b].some((n) => n === 2 || n === 6) ? "neutral" : "space";
  return (OUT.includes(a) && OUT.includes(b)) || (NEAR.includes(a) && NEAR.includes(b)) ? "friends" : "neutral";
}
export function twoMonths(a: string, b: string, from: Date) { return Array.from({ length: 12 }, (_, i) => { const d = new Date(from.getFullYear(), from.getMonth() + i, 15, 12), x = personalCycles(a, d).month, y = personalCycles(b, d).month; return { d, a: x, b: y, tune: tuneOf(x, y) }; }); }
export const lifeOf = (date: string) => reduce(numerology(date).lifePath, false);

/** One form of a name: how it is called, how it feels, how it looks. */
export function nameForm(v: string) { if (!letters(v)) return null; const n = numerology("2000-01-01", v); return { n: n.expression!, soul: n.soulUrge || null, mask: n.personality || null }; }
