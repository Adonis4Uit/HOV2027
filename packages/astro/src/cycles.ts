import * as A from "astronomy-engine";
import { CHIRON, CHIRON_FIRST, CHIRON_FROM, CHIRON_STEP } from "./chiron-data.js";
import { norm360 } from "./zodiac.js";

/** Cycles of the sky: returns of a planet to its place at birth, Lilith and Chiron, the void Moon, the Chinese year. Only this file is loaded by the pages that need it (`@hov/astro/cycles`). */
export type AnyBody = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";
const DAY = 86_400_000;
const lonOf = (body: AnyBody, ms: number) => { const t = A.MakeTime(new Date(ms)); return norm360(A.SphereFromVector(A.RotateVector(A.Rotation_EQJ_ECT(t), A.GeoVector(A.Body[body], t, true))).lon); };
export const longitudeOf = (body: AnyBody, d: Date) => lonOf(body, d.getTime());
/** Distance on the circle, −180…180. */
export const gap = (a: number, b: number) => ((a - b + 540) % 360) - 180;

/** Every moment between two dates in which the planet passes over a degree (three times when it is retrograde there). */
export function passages(body: AnyBody, degree: number, from: Date, to: Date, stepDays = 4): Date[] {
  const out: Date[] = [], f = (ms: number) => gap(lonOf(body, ms), degree), step = stepDays * DAY;
  let a = from.getTime(), fa = f(a);
  while (a < to.getTime()) {
    const b = Math.min(a + step, to.getTime()), fb = f(b);
    if (fa * fb <= 0 && Math.abs(fa - fb) < 180 && fa !== fb) {
      let lo = a, hi = b; const s = Math.sign(fa) || -Math.sign(fb);
      while (hi - lo > 60_000) { const m = (lo + hi) / 2; if ((Math.sign(f(m)) || s) === s) lo = m; else hi = m; }
      out.push(new Date(hi));
    }
    a = b; fa = fb;
  }
  return out;
}

export type Return = { exact: Date[]; from: Date; to: Date };
/** The returns of Saturn in a life (about every 29 years and a half): the exact days and the season around them (Saturn within 5° of its place). */
export function saturnReturns(birth: Date, lon: number, years = 92): Return[] {
  const hits = passages("Saturn", lon, new Date(birth.getTime() + 20 * 365.25 * DAY), new Date(birth.getTime() + years * 365.25 * DAY), 8), out: Return[] = [];
  for (const h of hits) { const last = out.at(-1); if (last && h.getTime() - last.exact.at(-1)!.getTime() < 3 * 365 * DAY) last.exact.push(h); else out.push({ exact: [h], from: h, to: h }); }
  for (const r of out) {
    let a = r.exact[0]!.getTime(), b = r.exact.at(-1)!.getTime();
    while (Math.abs(gap(lonOf("Saturn", a), lon)) < 5) a -= 5 * DAY;
    while (Math.abs(gap(lonOf("Saturn", b), lon)) < 5) b += 5 * DAY;
    r.from = new Date(a); r.to = new Date(b);
  }
  return out;
}

/** The Venus years between two dates: each begins with the first passage of Venus over her place at birth (three passages when she is retrograde there). */
export function venusYears(lon: number, from: Date, to: Date): Return[] {
  const sets: Return[] = [];
  for (const h of passages("Venus", lon, from, to, 3)) { const l = sets.at(-1); if (l && h.getTime() - l.exact.at(-1)!.getTime() < 120 * DAY) { l.exact.push(h); l.to = h; } else sets.push({ exact: [h], from: h, to: h }); }
  return sets;
}
/** The last time Venus came back to her place at birth, and the next one. */
export function venusReturns(lon: number, now = new Date()): { last: Return; next: Return } {
  const sets = venusYears(lon, new Date(now.getTime() - 640 * DAY), new Date(now.getTime() + 640 * DAY));
  const i = Math.max(0, sets.filter((s) => s.from.getTime() <= now.getTime()).length - 1);
  return { last: sets[i]!, next: sets[i + 1]! };
}

/** Black Moon Lilith, the mean one of every ephemeris: the farthest point of the Moon's orbit. */
export function lilith(d: Date): number {
  const T = (A.MakeTime(d).tt) / 36525;
  return norm360(83.3532465 + 4069.0137287 * T - 0.01032 * T * T - (T * T * T) / 80053 + 180);
}

let table: Float64Array | null = null;
/** Chiron, 1920–2050 (null outside). */
export function chiron(d: Date): number | null {
  if (!table) {
    const raw = atob(CHIRON), n = raw.length / 2, t = new Float64Array(n + 1);
    t[0] = CHIRON_FIRST;
    for (let i = 0; i < n; i++) { const v = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8); t[i + 1] = t[i]! + (v > 32767 ? v - 65536 : v); }
    table = t;
  }
  const u = (d.getTime() - CHIRON_FROM) / CHIRON_STEP, i = Math.floor(u), f = u - i;
  if (i < 1 || i + 2 >= table.length) return null;
  const [p0, p1, p2, p3] = [table[i - 1]!, table[i]!, table[i + 1]!, table[i + 2]!];
  return norm360((p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))) / 100);
}

export type VoidMoon = { from: Date; to: Date; /** The sign she leaves (0–11) and the one she enters. */ out: number; into: number; last: { body: AnyBody; angle: 0 | 60 | 90 | 120 | 180 } | null };
const OTHERS: AnyBody[] = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const ANGLES = [0, 60, 90, 120, 180, 240, 270, 300];
/** The hours of the void Moon: from her last major aspect in a sign (with the Sun and the planets, Pluto included) to the next sign. */
export function voidMoons(from: Date, days: number): VoidMoon[] {
  const out: VoidMoon[] = [], end = from.getTime() + days * DAY, sign = (ms: number) => Math.floor(lonOf("Moon", ms) / 30);
  const turn = (a: number, b: number) => { const s = sign(a); while (b - a > 30_000) { const m = (a + b) / 2; if (sign(m) === s) a = m; else b = m; } return b; };
  // The entry into the sign where she is now.
  let a = from.getTime(); { const s = sign(a); let b = a; while (sign(b) === s) b -= 6 * 3_600_000; a = turn(b, b + 6 * 3_600_000); }
  while (a < end) {
    const s = sign(a + 60_000); let b = a + 48 * 3_600_000; while (sign(b) === s) b += 3 * 3_600_000; b = turn(b - 3 * 3_600_000 > a ? b - 3 * 3_600_000 : a + 60_000, b);
    let best = a, last: VoidMoon["last"] = null;
    for (const body of OTHERS) {
      const rel = (ms: number) => norm360(lonOf("Moon", ms) - lonOf(body, ms)), r0 = rel(a), total = norm360(rel(b) - r0);
      for (const ang of ANGLES) {
        const need = norm360(ang - r0); if (need > total) continue;
        // The Moon always moves faster: the distance grows steadily.
        let lo = a, hi = b; while (hi - lo > 30_000) { const m = (lo + hi) / 2; if (norm360(rel(m) - r0) < need) lo = m; else hi = m; }
        if (hi > best) { best = hi; last = { body, angle: (ang > 180 ? 360 - ang : ang) as 0 }; }
      }
    }
    if (b > from.getTime()) out.push({ from: new Date(best), to: new Date(b), out: s, into: (s + 1) % 12, last });
    a = b;
  }
  return out;
}

/** The day of the Chinese new year (in China): the second new moon after the one of the winter solstice. */
export function chineseNewYear(year: number): Date {
  const day = (t: A.AstroTime) => Math.floor((t.date.getTime() + 8 * 3_600_000) / DAY), solstice = day(A.Seasons(year - 1).dec_solstice);
  let m = A.SearchMoonPhase(0, A.MakeTime(new Date(Date.UTC(year - 1, 10, 18))), 40)!;
  const list: number[] = [];
  for (let i = 0; i < 6; i++) { list.push(day(m)); m = A.SearchMoonPhase(0, m.AddDays(20), 40)!; }
  return new Date(list[list.filter((d) => d <= solstice).length + 1]! * DAY);
}
/** Animal (0 = Rat … 11 = Pig) and element (0 wood, 1 fire, 2 earth, 3 metal, 4 water) of a day, with the first day of that year. */
export function chineseSign(date: string): { year: number; animal: number; element: number; yang: boolean; begins: string } {
  const y = Number(date.slice(0, 4)), t = Date.parse(`${date}T00:00:00Z`), n = chineseNewYear(y), year = t < n.getTime() ? y - 1 : y;
  const k = (((year - 4) % 60) + 60) % 60;
  return { year, animal: k % 12, element: Math.floor((k % 10) / 2), yang: k % 2 === 0, begins: (year === y ? n : chineseNewYear(year)).toISOString().slice(0, 10) };
}
