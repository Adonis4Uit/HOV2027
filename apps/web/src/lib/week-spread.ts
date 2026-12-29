import { classicPatches, classicWith, elementOf } from "./brain/tarot-read";
import cross from "./brain/tarot-cross.json";
import type { Lang } from "./tarot";
import { datesOf, moveWeek, weekNow } from "./week-question";

/** H11 (switch «weekSpread»): three cards for everybody, the same for the whole week, worked out from the week itself: nobody chooses them, us included. */
export type WeekCard = { n: number; say: string; tip: string };
export type WeekSpreadData = { week: string; dates: string; cards: [WeekCard, WeekCard, WeekCard]; wear: string };
export const SPREAD_FIRST = "2026-W50";

/** A small, well mixed generator from a text (xmur3 + mulberry32): the same week gives the same cards on every device. */
function dice(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** One major arcanum and two cards from the whole deck, all different. */
export function weekCards(week: string): [number, number, number] {
  const r = dice(`hov-week-${week}`), a = 1 + Math.floor(r() * 22); let b = a, c = a;
  while (b === a) b = 1 + Math.floor(r() * 78);
  while (c === a || c === b) c = 1 + Math.floor(r() * 78);
  return [a, b, c];
}
type Fmt = Parameters<typeof datesOf>[1];
export async function weekSpreads(l: Lang, fmt: Fmt, n = 4): Promise<WeekSpreadData[]> {
  const p = await classicPatches(), X = cross as unknown as { fabric: Record<string, Record<Lang, string>> }, out: WeekSpreadData[] = [];
  for (let w = weekNow(); out.length < n && w >= SPREAD_FIRST; w = moveWeek(w, -1)) {
    const cards = weekCards(w).map((x) => { const c = classicWith(x, l, p[String(x)]); return { n: x, say: c.up, tip: c.tip }; }) as WeekSpreadData["cards"];
    out.push({ week: w, dates: datesOf(w, fmt), cards, wear: X.fabric[elementOf(cards[2].n)]![l] });
  }
  return out;
}

/** The answers below the spread need the database step of N102 (week_answers accepts «<week>-spread»). */
export const SPREAD_TALK = false;
