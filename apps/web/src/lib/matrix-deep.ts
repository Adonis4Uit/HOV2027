/** N89: what the page «The Matrix in depth» works out from a date of birth. Pure functions, in the browser: nothing is sent. */
import { ageAt, ageLine, ageOn, matrixPro, type ProKey, type ProMatrix, relationArcanum, yearOf } from "./matrix-pro";
import { arcana } from "./numerology";

export const TEMPER: Record<number, "go" | "keep" | "give" | "in"> = { 1: "go", 7: "go", 10: "go", 15: "go", 16: "go", 22: "go", 4: "keep", 5: "keep", 8: "keep", 11: "keep", 21: "keep", 3: "give", 6: "give", 14: "give", 17: "give", 19: "give", 2: "in", 9: "in", 12: "in", 13: "in", 18: "in", 20: "in" };
export type Clash = { a: ProKey; b: ProKey; x: number; y: number; key: string; w: number };
const MAIN = ["A", "B", "C", "D", "E", "love", "money"] as const;
const HARD: Record<string, number> = { "go-in": 6, "go-keep": 5, "give-in": 4, "give-keep": 3.5, "give-go": 3, "in-keep": 2.5, "go-go": 2, "keep-keep": 1.8, "in-in": 1.6, "give-give": 1.5 };
/** Two points that pull in different directions, the loudest first; the centre and the first card count more. */
export function clashes(m: ProMatrix): Clash[] {
  const out: Clash[] = [], seen = new Set<string>();
  MAIN.forEach((a, i) => MAIN.slice(i + 1).forEach((b) => {
    const x = m[a], y = m[b], id = [x, y].sort((p, q) => p - q).join("-"); if (x === y || seen.has(id)) return; seen.add(id);
    const key = [TEMPER[x]!, TEMPER[y]!].sort().join("-"); out.push({ a, b, x, y, key, w: HARD[key]! + (a === "E" || b === "E" ? 1 : 0) + (a === "A" || b === "A" ? 0.6 : 0) });
  }));
  return out.sort((p, q) => q.w - p.w).slice(0, 4);
}
export const STORY = ["A", "E", "B", "love", "money", "D", "F", "personal"] as const satisfies readonly ProKey[];
export function nowOf(date: string, now: Date) {
  const y = now.getFullYear(), age = (now.getTime() - new Date(`${date}T12:00:00`).getTime()) / 31_556_952_000, { now: at, next } = ageAt(ageLine(matrixPro(date)), age), year = yearOf(date, y), month = arcana(year + now.getMonth() + 1);
  return { age: ageOn(date, now), at, next, year, month, day: arcana(month + now.getDate()) };
}
/** The two people year by year, from the day they met. */
export function together(a: string, b: string, met: string, now: Date) {
  const from = Number(met.slice(0, 4)), to = Math.max(now.getFullYear() + 3, from + 5);
  return { own: relationArcanum(met), years: Array.from({ length: to - from + 1 }, (_, i) => { const y = from + i, x = yearOf(a, y), z = yearOf(b, y); return { y, a: x, b: z, n: arcana(x + z) }; }) };
}
export const TOPICS = ["love", "work", "money", "family", "choice", "self", "time"] as const;
export type Topic = (typeof TOPICS)[number];
/** Where each question goes to knock: three points of the Matrix and what is asked of each. «now» = the arcanum of this month. */
export const DOORS: Record<Topic, [ProKey | "now" | "year", string][]> = {
  love: [["D2", "li"], ["love", "ld"], ["now", "mn"]], work: [["C", "ro"], ["B", "gift"], ["now", "mn"]], money: [["C2", "mi"], ["money", "md"], ["year", "year"]], family: [["F", "family"], ["G", "family"], ["E", "un"]],
  choice: [["E", "plus"], ["D", "lesson"], ["now", "mn"]], self: [["A", "is"], ["E", "minus"], ["personal", "purpose"]], time: [["year", "year"], ["now", "mn"], ["D", "un"]],
};
const RX: [Topic, RegExp][] = [
  ["money", /pieni|zarob|zarab|dlug|kredyt|oszczedn|kupi|cen[aey]\b|money|debt|loan|salary|earn|afford|sav(e|ing)|soldi|denaro|debit|mutuo|stipendio|guadagn|risparmi/],
  ["work", /prac[aeyuo]|zawod|szef|firm|karier|projekt|awans|studi|egzamin|\bjobs?\b|\bwork|career|boss|business|promotion|exam|lavor|carriera|capo\b|aziend|promozion|esame/],
  ["family", /mam[aeyo]\b|matk|ojc|tat[aeyo]\b|rodzin|rodzic|siostr|brat|dzieck|dzieci|cork|\bsyn|mother|father|mum|mom|dad\b|famil|sister|brother|child|daughter|\bson\b|madre|padre|mamma|papa|sorella|fratell|figli|genitor/],
  ["love", /milos|kocha|zwiaz|maz\b|mez[aeo]|zon[aeyo]\b|chlopak|dziewczyn|partner|rozst|slub|randk|\blove|relationship|husband|wife|boyfriend|girlfriend|marr|wedding|break ?up|amor|amo\b|ama\b|relazion|marit|moglie|fidanzat|ragazz|matrimoni|lasciar/],
  ["choice", /\bczy\b|wybra|wybor|decyz|zdecyd|should i|choose|choice|decid|whether|scegli|scelt|decis|decid|devo|dovrei/],
  ["time", /kiedy|kiedys|jak dlugo|ile czasu|\bwhen\b|how long|quando|quanto tempo/],
];
/** What a question is about; null when the words say nothing to us (then she chooses). */
export function topicOf(q: string): Topic | null {
  const s = q.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
  return s.trim().length < 4 ? null : (RX.find(([, r]) => r.test(s))?.[0] ?? null);
}
/** The octagram for the sheet to colour: every point with its place, in a square of 1000. */
export function sheetPoints(m: ProMatrix): { k: ProKey; n: number; x: number; y: number; r: number }[] {
  const o: [ProKey, number, number][] = [["A", -1, 0], ["B", 0, -1], ["C", 1, 0], ["D", 0, 1]], d: [ProKey, number, number][] = [["F", -0.707, -0.707], ["G", 0.707, -0.707], ["H", 0.707, 0.707], ["I", -0.707, 0.707]], out: { k: ProKey; n: number; x: number; y: number; r: number }[] = [];
  const add = (k: ProKey, x: number, y: number, r: number) => out.push({ k, n: m[k], x: Math.round(500 + x * 430), y: Math.round(500 + y * 430), r });
  for (const [k, x, y] of o) { add(k, x, y, 46); ([["1", 0.77, 34], ["2", 0.58, 34], ["3", 0.4, 28]] as const).forEach(([i, f, r]) => add(`${k}${i}` as ProKey, x * f, y * f, r)); }
  for (const [k, x, y] of d) { add(k, x, y, 46); ([["1", 0.78, 32], ["2", 0.6, 32]] as const).forEach(([i, f, r]) => add(`${k}${i}` as ProKey, x * f, y * f, r)); }
  add("E", 0, 0, 74);
  return out;
}
