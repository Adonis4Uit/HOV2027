/** N89: the numbers worked out step by step, and those the first page does not show. Pure functions, in the browser: nothing is sent. */
import { LETTER, letters, numerology, personalCycles, reduce, VOWELS } from "./numerology";

const add = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
/** Every passage of a reduction: 47 → 11. Master numbers stop it. */
export function path(n: number, masters = true): number[] { const out = [n]; let v = n; while (v > 9 && !(masters && (v === 11 || v === 22 || v === 33))) { v = add(v); out.push(v); } return out; }
const DEBTS = [13, 14, 16, 19];
export type Step = { k: "life" | "expression" | "soul" | "mask" | "birthday" | "year" | "maturity"; n: number; /** «24 → 6» for the parts of a date. */ parts: number[][]; letters?: { c: string; v: number; on: boolean }[]; sum: number[]; debt: number | null };
const step = (k: Step["k"], parts: number[][], total: number, masters = true, l?: Step["letters"]): Step => { const sum = path(total, masters); return { k, n: sum.at(-1)!, parts, sum, letters: l, debt: DEBTS.find((d) => sum.includes(d)) ?? null }; };

export function numberSteps(date: string, name: string, now: Date): Step[] {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number], ps = [path(d), path(m), path(y)], last = (p: number[]) => p.at(-1)!, l = letters(name);
  const life = step("life", ps, ps.reduce((s, p) => s + last(p), 0)), out: Step[] = [life];
  if (l) {
    const spell = (pick: (c: string) => boolean) => [...l].map((c) => ({ c, v: LETTER[c] ?? 0, on: pick(c) })), sum = (x: { v: number; on: boolean }[]) => x.reduce((s, q) => s + (q.on ? q.v : 0), 0);
    for (const [k, f] of [["expression", () => true], ["soul", (c: string) => VOWELS.has(c)], ["mask", (c: string) => !VOWELS.has(c)]] as const) { const x = spell(f), s = sum(x); if (s) out.push(step(k, [], s, true, x)); }
  }
  out.push(step("birthday", [], d));
  const yp = [path(d), path(m), path(now.getFullYear())]; out.push(step("year", yp, yp.reduce((s, p) => s + last(p), 0), false));
  const ex = out.find((x) => x.k === "expression");
  if (ex) out.push({ ...step("maturity", [[life.n], [ex.n]], life.n + ex.n), debt: null });
  // A birthday 13, 14, 16 or 19 is one of the four tasks as it stands.
  const b = out.find((x) => x.k === "birthday")!; b.debt = DEBTS.includes(d) ? d : null;
  return out;
}
const PAIRS: [Step["k"], Step["k"]][] = [["life", "expression"], ["life", "soul"], ["soul", "mask"], ["expression", "soul"], ["life", "birthday"], ["life", "year"], ["expression", "mask"]];
export const talkPairs = (s: Step[]) => PAIRS.flatMap(([a, b]) => { const x = s.find((q) => q.k === a), y = s.find((q) => q.k === b); return x && y ? [{ a, b, x: x.n, y: y.n }] : []; });
/** The number that returns most among the main ones, or the life path. */
export function chief(s: Step[]) { const c = new Map<number, number>(); for (const x of s) if (x.k !== "year" && x.k !== "maturity") { const b = reduce(x.n, false); c.set(b, (c.get(b) ?? 0) + 1); } const [n, t] = [...c].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]; return t > 1 ? { n, t } : { n: s[0]!.n, t: 1 }; }

/** The Chaldean table: 9 is sacred and belongs to no letter. */
export const CHALDEAN: Record<string, number> = Object.fromEntries(Object.entries({ 1: "aijqy", 2: "bkr", 3: "cgls", 4: "dmt", 5: "ehnx", 6: "uvw", 7: "oz", 8: "fp" }).flatMap(([n, l]) => [...l].map((c) => [c, Number(n)])));
export function twoSchools(name: string) {
  const l = letters(name), sum = (t: Record<string, number>) => [...l].reduce((s, c) => s + (t[c] ?? 0), 0), p = path(sum(LETTER)), c = path(sum(CHALDEAN), false);
  // The «compound» number is the last with two digits: over 52 it is added once more.
  return { rows: [...l].map((x) => ({ c: x, p: LETTER[x] ?? 0, h: CHALDEAN[x] ?? 0 })), p, c, compound: c.find((x) => x >= 10 && x <= 52) ?? null };
}
/** First letter and first vowel of the first name. */
export function firstOf(name: string) { const l = letters(name.trim().split(/\s+/)[0] ?? ""); return { letter: l[0] ?? "", vowel: [...l].find((c) => VOWELS.has(c)) ?? "" }; }
/** Numbers of a due date and of a first name with the family name. */
export function babyName(first: string, family: string, date: string) { const n = numerology(date, `${first} ${family}`); return { life: n.lifePath, expression: n.expression ?? 0, soul: n.soulUrge ?? 0, first: reduce([...letters(first)].reduce((s, c) => s + (LETTER[c] ?? 0), 0)) }; }
/** A number seen in a dream, read with a date of birth. */
export function dreamNumber(raw: string, date: string | null, now: Date) {
  const d = raw.replace(/\D/g, "").slice(0, 12); if (!d) return null;
  const v = Number(d), p = v === 0 ? [0] : path(v > 9 ? v : v), n = p.at(-1)!, links: ("life" | "day" | "year" | "month")[] = [];
  if (date) { const x = numerology(date, null, now), base = reduce(n, false); if (reduce(x.lifePath, false) === base) links.push("life"); if (reduce(x.birthday, false) === base) links.push("day"); if (personalCycles(date, now).year === base) links.push("year"); if (reduce(Number(date.slice(5, 7)), false) === base) links.push("month"); }
  return { v: d, path: p, n, links: n === 0 ? [] : links };
}
/** The twelve themes shared by numbers and arcana: the numbers and the cards that speak of each. */
export const THEMES: { k: string; num: number[]; arc: number[] }[] = [
  { k: "start", num: [1], arc: [1, 22, 7] }, { k: "bond", num: [2, 6], arc: [6, 2, 14] }, { k: "voice", num: [3], arc: [3, 17, 19] }, { k: "order", num: [4, 22], arc: [4, 8, 21] }, { k: "free", num: [5], arc: [22, 10, 7, 13] }, { k: "care", num: [6, 33], arc: [3, 6, 14, 17] },
  { k: "depth", num: [7, 11], arc: [9, 2, 18, 12] }, { k: "power", num: [8, 1], arc: [11, 8, 15, 4] }, { k: "whole", num: [9], arc: [21, 20, 13, 19] }, { k: "turn", num: [9, 5], arc: [13, 16, 20, 10] }, { k: "light", num: [11, 3], arc: [17, 19, 18, 20] }, { k: "wise", num: [7, 9, 33], arc: [5, 9, 2, 20] },
];
/** E100: how much each of the three languages speaks of every theme. «all» = said by all three, «two» = by two of them; the strongest first. */
export function threeTongues(numbers: number[], matrix: number[], arcana: number[]) {
  const w = [2, 1.5, 1], num = (t: (typeof THEMES)[number]) => numbers.reduce((s, n, i) => s + (t.num.includes(n) ? w[i]! : t.num.includes(reduce(n, false)) ? w[i]! / 2 : 0), 0), arc = (t: (typeof THEMES)[number], l: number[]) => l.reduce((s, n, i) => s + (t.arc.includes(n) ? w[i]! : 0), 0);
  const all = THEMES.map((t) => { const a = num(t), b = arc(t, matrix), c = arc(t, arcana), who = [a, b, c].filter(Boolean).length; return { k: t.k, a, b, c, who, sum: a + b + c }; }).sort((x, y) => y.who - x.who || y.sum - x.sum);
  return { all: all.filter((t) => t.who === 3), two: all.filter((t) => t.who === 2), list: all };
}
