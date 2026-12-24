import * as A from "astronomy-engine";
import { type AnyBody, gap, longitudeOf } from "./cycles.js";
import { norm360 } from "./zodiac.js";

/** Venus and her cycle of nineteen months, Jupiter's year, the sky of one night, the sidereal zodiac. Loaded only by the pages that need it (`@hov/astro/skies`). */
const DAY = 86_400_000;

export type VenusCycle = { /** The nine edges of the eight chapters: chapter n runs from edges[n-1] to edges[n]. */ edges: Date[]; /** Inferior conjunction, highest in the morning, superior conjunction, highest in the evening, next inferior conjunction. */ meet: Date; west: Date; behind: Date; east: Date; next: Date };
const meetAfter = (ms: number) => A.SearchRelativeLongitude(A.Body.Venus, 0, new Date(ms)).date.getTime();
/** The cycle of Venus that contains a day: it begins when she passes between the Earth and the Sun. */
export function venusCycle(d: Date): VenusCycle {
  const t = d.getTime(); let i0 = meetAfter(t - 640 * DAY);
  for (let n = meetAfter(i0 + 300 * DAY); n - 5 * DAY <= t; n = meetAfter(i0 + 300 * DAY)) i0 = n;
  const i1 = meetAfter(i0 + 300 * DAY), west = A.SearchMaxElongation(A.Body.Venus, new Date(i0 + 5 * DAY)).time.date.getTime(), s = A.SearchRelativeLongitude(A.Body.Venus, 180, new Date(i0 + 100 * DAY)).date.getTime(), east = A.SearchMaxElongation(A.Body.Venus, new Date(s + 5 * DAY)).time.date.getTime();
  // Venus cannot be seen for about five days on each side of the first meeting and five weeks on each side of the second one; she is brightest 36 days from the first.
  const gone = s - 37 * DAY, back = s + 37 * DAY, D = (x: number) => new Date(x);
  return { edges: [i0 - 5 * DAY, i0 + 5 * DAY, i0 + 36 * DAY, (west + gone) / 2, gone, back, (back + east) / 2, i1 - 36 * DAY, i1 - 5 * DAY].map(D), meet: D(i0), west: D(west), behind: D(s), east: D(east), next: D(i1) };
}
/** Which of the eight chapters (1–8) of the cycle a day belongs to, with its first and last day. */
export function venusChapter(d: Date): { n: number; from: Date; to: Date; cycle: VenusCycle } {
  const cycle = venusCycle(d), n = Math.min(8, Math.max(1, cycle.edges.filter((e) => e.getTime() <= d.getTime()).length));
  return { n, from: cycle.edges[n - 1]!, to: cycle.edges[n]!, cycle };
}
/** The next time chapter n begins after a day. */
export function nextChapter(n: number, after: Date): { from: Date; to: Date } {
  let c = venusCycle(after);
  for (let k = 0; k < 3; k++) { if (c.edges[n - 1]!.getTime() > after.getTime()) break; c = venusCycle(new Date(c.next.getTime() + DAY)); }
  return { from: c.edges[n - 1]!, to: c.edges[n]! };
}

export type Stay = { sign: number; from: Date; to: Date };
/** The stays of a planet in the signs between two dates (it can come back to the sign before, when it is retrograde). */
export function stays(body: AnyBody, from: Date, to: Date, step = 3): Stay[] {
  const sign = (ms: number) => Math.floor(longitudeOf(body, new Date(ms)) / 30), out: Stay[] = []; let a = from.getTime(), s = sign(a), begin = a;
  while (a < to.getTime()) {
    const b = Math.min(a + step * DAY, to.getTime()), s2 = sign(b);
    if (s2 !== s) { let lo = a, hi = b; while (hi - lo > 60_000) { const m = (lo + hi) / 2; if (sign(m) === s) lo = m; else hi = m; } out.push({ sign: s, from: new Date(begin), to: new Date(hi) }); begin = hi; s = s2; }
    a = b;
  }
  out.push({ sign: s, from: new Date(begin), to }); return out;
}
/** The weeks in which a planet goes backwards between two dates. */
export function backwards(body: AnyBody, from: Date, to: Date): { from: Date; to: Date }[] {
  const rx = (ms: number) => gap(longitudeOf(body, new Date(ms + 43_200_000)), longitudeOf(body, new Date(ms - 43_200_000))) < 0, out: { from: Date; to: Date }[] = []; let open: number | null = rx(from.getTime()) ? from.getTime() : null;
  const edge = (a: number, b: number, was: boolean) => { while (b - a > 3_600_000) { const m = (a + b) / 2; if (rx(m) === was) a = m; else b = m; } return b; };
  for (let a = from.getTime(), was = open !== null; a < to.getTime(); a += 3 * DAY) { const b = Math.min(a + 3 * DAY, to.getTime()), now = rx(b); if (now !== was) { const e = edge(a, b, was); if (now) open = e; else { out.push({ from: new Date(open!), to: new Date(e) }); open = null; } was = now; } }
  if (open !== null) out.push({ from: new Date(open), to }); return out;
}

/** The distance between the tropical and the Indian (Lahiri) zodiac, in degrees. */
export const ayanamsa = (d: Date) => { const T = (d.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY); return 23.85306 + 1.396971 * T + 0.0003086 * T * T; };
/** Longitude in the sidereal zodiac of Indian astrology. */
export const siderealOf = (lon: number, d: Date) => norm360(lon - ayanamsa(d));
/** Lunar mansion (0–26) of a sidereal longitude. */
export const mansionOf = (sid: number) => Math.min(26, Math.floor(norm360(sid) / (360 / 27)));

export type Seen = { body: "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn"; /** From when to when it can be seen (the sky dark enough, the planet high enough). */ from: Date; to: Date; /** When it stands highest inside that time. */ best: Date; /** Height and direction at the best moment, in degrees. */ alt: number; az: number; mag: number; /** Lit part, 0–1. */ lit: number };
export type Night = { sunset: Date; sunrise: Date; /** The sky is dark enough for the bright planets. */ dark: Date; dawn: Date; seen: Seen[]; hidden: Seen["body"][] };
const EYES: Seen["body"][] = ["Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
export const heightOf = (body: Seen["body"] | "Sun", when: Date, lat: number, lon: number) => { const o = new A.Observer(lat, lon, 0), e = A.Equator(A.Body[body], when, o, true, true), h = A.Horizon(when, o, e.ra, e.dec, "normal"); return { alt: h.altitude, az: h.azimuth }; };
/** What can be seen without a telescope in the night that begins (or has already begun) on that day. Null where the Sun does not set. */
export function nightSky(lat: number, lon: number, now = new Date()): Night | null {
  const o = new A.Observer(lat, lon, 0), rise = (from: Date, dir: 1 | -1) => A.SearchRiseSet(A.Body.Sun, o, dir, from, 1.5)?.date ?? null;
  let sunset = rise(now, -1), sunrise: Date | null;
  // Already night: the evening before counts.
  if (heightOf("Sun", now, lat, lon).alt < -0.8) sunset = rise(new Date(now.getTime() - DAY), -1);
  if (!sunset) return null;
  sunrise = rise(new Date(sunset.getTime() + 60_000), 1); if (!sunrise) return null;
  const STEP = 5 * 60_000, times: { t: Date; sun: number }[] = [];
  for (let t = sunset.getTime(); t <= sunrise.getTime(); t += STEP) { const d = new Date(t); times.push({ t: d, sun: heightOf("Sun", d, lat, lon).alt }); }
  const seen: Seen[] = [], hidden: Seen["body"][] = [];
  for (const body of EYES) {
    const mid = new Date((sunset.getTime() + sunrise.getTime()) / 2), ill = A.Illumination(A.Body[body], mid), mag = ill.mag, lit = ill.phase_fraction;
    // Venus, Jupiter and the Moon show already in the twilight; the others need a darker sky.
    const sun = body === "Moon" ? -1 : mag < -3 ? -3 : mag < -1 ? -5 : mag < 0.6 ? -7 : -9, low = body === "Moon" || mag < -3 ? 4 : mag < -1 ? 6 : 8;
    let best: Seen | null = null, from: Date | null = null, to: Date | null = null, open = true;
    if (!(body === "Moon" && lit < 0.02)) for (const x of times) {
      if (x.sun > sun) { if (from) open = false; continue; }
      const h = heightOf(body, x.t, lat, lon); if (h.alt < low) { if (from) open = false; continue; }
      if (!open) continue; if (!from) from = x.t; to = x.t;
      if (!best || h.alt > best.alt) best = { body, from, to: x.t, best: x.t, alt: h.alt, az: h.az, mag, lit };
    }
    if (best && from && to && to.getTime() - from.getTime() >= 15 * 60_000) seen.push({ ...best, from, to }); else hidden.push(body);
  }
  const dark = times.find((x) => x.sun < -6)?.t ?? sunset, dawn = [...times].reverse().find((x) => x.sun < -6)?.t ?? sunrise;
  return { sunset, sunrise, dark, dawn, seen: seen.sort((a, b) => a.from.getTime() - b.from.getTime() || a.mag - b.mag), hidden };
}

export type Touch = { body: AnyBody; point: string; angle: 0 | 60 | 90 | 120 | 180; /** Distance from the exact angle, in degrees. */ off: number };
const MOVERS: [AnyBody, number][] = [["Moon", 6], ["Sun", 1.5], ["Mercury", 1.5], ["Venus", 1.5], ["Mars", 1.5], ["Jupiter", 1.2], ["Saturn", 1.2], ["Uranus", 1], ["Neptune", 1], ["Pluto", 1]];
/** The planets that touch the points of a birth chart on a day (at noon), the closest first. */
export function touches(natal: Record<string, number>, day: Date): Touch[] {
  const out: Touch[] = [];
  for (const [body, orb] of MOVERS) { const l = longitudeOf(body, day); for (const [point, lon] of Object.entries(natal)) for (const angle of [0, 60, 90, 120, 180] as const) { const off = Math.abs(Math.abs(gap(l, lon)) - angle); if (off <= orb) out.push({ body, point, angle, off }); } }
  return out.sort((a, b) => a.off / (a.body === "Moon" ? 6 : 1.5) - b.off / (b.body === "Moon" ? 6 : 1.5));
}
