// The member's own sky over time: twelve months of transits, the Moon's return, the progressed Moon. Server side.
import { ascendant, eclipticLongitude, SIGNS, toZodiac, type Body, type Sign } from "@hov/astro";
import { ASPECTS, type Aspect } from "./my-transits";

const H = 3_600_000, DAY = 24 * H;
export const LINE_POINTS = ["sun", "moon", "venus", "mars", "ascendant"] as const;
export type LinePoint = (typeof LINE_POINTS)[number];
export type LineBody = "Jupiter" | "Saturn" | "Mars" | "Venus";
/** One passage: from when to when it is felt, and the day it is exact. */
export type Passage = { body: LineBody; point: LinePoint; aspect: Aspect; from: string; peak: string; to: string; slow: boolean };
const off = (lon: number, natal: number, target: number) => ((((lon - natal - target) % 360) + 540) % 360) - 180;
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Jupiter and Saturn on every point, Mars and Venus only where they are felt most (their strongest meetings). */
const PLAN: { body: LineBody; orb: number; slow: boolean; aspects: readonly Aspect[]; points: readonly LinePoint[] }[] = [
  { body: "Jupiter", orb: 1.6, slow: true, aspects: ASPECTS, points: LINE_POINTS },
  { body: "Saturn", orb: 1.6, slow: true, aspects: ASPECTS, points: LINE_POINTS },
  { body: "Mars", orb: 1, slow: false, aspects: [0, 90, 120, 180], points: ["sun", "venus", "mars"] },
  { body: "Venus", orb: 1, slow: false, aspects: [0, 120, 180], points: ["sun", "moon", "venus", "ascendant"] },
];

export function yearLine(natal: Partial<Record<LinePoint, number>>, start: Date, days = 365): Passage[] {
  const t0 = Math.floor(start.getTime() / DAY) * DAY + 12 * H;
  const out: Passage[] = [];
  for (const p of PLAN) {
    // Ten days of margin on both sides, so a passage already begun or not yet finished keeps its true limits.
    const N = days + (p.slow ? 160 : 40), S = p.slow ? 80 : 20;
    const L = Array.from({ length: N }, (_, i) => eclipticLongitude(p.body as Body, new Date(t0 + (i - S) * DAY)));
    for (const point of p.points) {
      const lon = natal[point];
      if (typeof lon !== "number" || !Number.isFinite(lon)) continue;
      for (const aspect of p.aspects) for (const tg of aspect === 0 || aspect === 180 ? [aspect] : [aspect, -aspect]) {
        let a = -1, best = 9, at = 0;
        for (let i = 0; i <= N; i++) {
          const d = i < N ? Math.abs(off(L[i]!, lon, tg)) : 9;
          if (d <= p.orb) { if (a < 0) { a = i; best = 9; } if (d < best) { best = d; at = i; } }
          else if (a >= 0) {
            const from = t0 + (a - S) * DAY, to = t0 + (i - 1 - S) * DAY;
            if (to >= t0 && from < t0 + days * DAY) out.push({ body: p.body, point, aspect, from: day(from), peak: day(t0 + (at - S) * DAY), to: day(to), slow: p.slow });
            a = -1;
          }
        }
      }
    }
  }
  return out.sort((x, y) => x.from.localeCompare(y.from));
}

export type MoonReturn = { at: string; asc: Sign | null; house: number | null; venus: Sign };
/** The next times the Moon comes back to where it was at birth (about every 27 days), with the rising sign of that minute at `place`. */
export function moonReturns(natalMoon: number, from: Date, place: { latitude: number; longitude: number } | null, count = 4): MoonReturn[] {
  const out: MoonReturn[] = [];
  const g = (t: number) => off(eclipticLongitude("Moon", new Date(t)), natalMoon, 0);
  let t = from.getTime(), prev = g(t);
  for (let i = 0; i < count * 58 && out.length < count; i++) {
    const n = t + 12 * H, cur = g(n);
    if (prev < 0 && cur >= 0 && cur - prev < 30) {
      let lo = t, hi = n;
      while (hi - lo > 60_000) { const m = (lo + hi) / 2; if (g(m) < 0) lo = m; else hi = m; }
      const d = new Date(hi);
      const asc = place ? toZodiac(ascendant(d, place.latitude, place.longitude)).sign : null;
      out.push({ at: d.toISOString(), asc, house: asc ? ((SIGNS.indexOf(toZodiac(natalMoon).sign) - SIGNS.indexOf(asc) + 12) % 12) + 1 : null, venus: toZodiac(eclipticLongitude("Venus", d)).sign });
    }
    t = n; prev = cur;
  }
  return out;
}

const YEAR = 365.2422 * DAY;
export type Chapter = { sign: Sign; from: string; to: string; now: boolean };
/** The progressed Moon: every day after birth stands for a year of life; the Moon walks one sign in about two and a half years. */
export function moonChapters(birth: Date, now: Date, before = 1, after = 3): { sign: Sign; degree: number; chapters: Chapter[] } {
  const lonAt = (real: number) => eclipticLongitude("Moon", new Date(birth.getTime() + ((real - birth.getTime()) / YEAR) * DAY));
  const signAt = (t: number) => toZodiac(lonAt(t)).sign;
  const step = 30 * DAY;
  /** The change of sign between two moments, to the day. */
  const edge = (lo: number, hi: number) => { const s = signAt(lo); while (hi - lo > DAY) { const m = (lo + hi) / 2; if (signAt(m) === s) lo = m; else hi = m; } return hi; };
  const n0 = now.getTime();
  const starts: number[] = [];
  let t = n0;
  while (starts.length < before + 1 && t > birth.getTime()) { const p = Math.max(birth.getTime(), t - step); if (signAt(p) !== signAt(t)) starts.unshift(edge(p, t)); t = p; if (p === birth.getTime()) { starts.unshift(p); break; } }
  t = n0;
  const ends: number[] = [];
  for (let i = 0; i < 200 && ends.length < after + 1; i++) { if (signAt(t + step) !== signAt(t)) ends.push(edge(t, t + step)); t += step; }
  const cuts = [...starts, ...ends];
  const chapters = cuts.slice(0, -1).map((a, i) => ({ sign: signAt((a + cuts[i + 1]!) / 2), from: day(a), to: day(cuts[i + 1]!), now: a <= n0 && cuts[i + 1]! > n0 }));
  const z = toZodiac(lonAt(n0));
  return { sign: z.sign, degree: Math.floor(z.degree), chapters };
}
