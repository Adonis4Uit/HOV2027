import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { PALETTES } from "./style";
import type { Garment } from "./tryon";

type RGB = [number, number, number];
const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Weighted RGB distance ("redmean"), close to how the eye tells colours apart.
const dist = (a: RGB, b: RGB) => {
  const r = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db);
};
/** Venus signs whose palette is closest to a colour, nearest first. */
export function signsForColor(hex: string): Sign[] {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return [];
  const c = rgb(hex);
  return [...SIGNS].map((s) => ({ s, d: Math.min(...PALETTES[s].map((h) => dist(c, rgb(h)))) })).sort((a, b) => a.d - b.d).map((x) => x.s);
}

export type LookReading = { signs: Sign[]; score: Record<string, number>; styles: Record<string, string>[]; colors: string[] };
/**
 * What a combination says: every piece votes for its Venus signs (the ones set in Admin, or the ones
 * its colour is closest to); clothes weigh more than accessories. Also the styles and colours of the look.
 */
export function readLook(wear: Garment[]): LookReading {
  const score: Record<string, number> = {};
  for (const g of wear) {
    const acc = g.category === "hat" || g.category === "shoes" || g.category === "jewelry";
    const own = (g.venus ?? []).filter((s): s is Sign => (SIGNS as readonly string[]).includes(s));
    const votes = own.length ? own.slice(0, 3) : signsForColor(g.color).slice(0, 2);
    votes.forEach((s, i) => (score[s] = (score[s] ?? 0) + (own.length ? 3 - i : 2 - i) * (acc ? 0.5 : 1)));
  }
  const signs = (Object.keys(score) as Sign[]).sort((a, b) => score[b]! - score[a]!);
  return { signs, score, styles: wear.map((g) => g.style).filter((x): x is Record<string, string> => !!x && Object.values(x).some(Boolean)), colors: [...new Set(wear.map((g) => g.color))] };
}
