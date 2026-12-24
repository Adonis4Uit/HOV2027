import "server-only";
import { eclipticLongitude } from "@hov/astro";
import { DEG, type AspectKind } from "./aspects";
import { BODY, type PlanetSlug } from "./planets";

const DAY = 86_400_000;
const wrap = (x: number) => ((((x % 360) + 540) % 360) - 180);
/** The next exact dates of an aspect in the sky (retrograde planets can make it three times). */
export function aspectDates(a: PlanetSlug, b: PlanetSlug, kind: AspectKind, count = 4, from = new Date()): string[] {
  const deg = DEG[kind], slow = a === "jupiter" && b === "saturn", moon = a === "moon" || b === "moon";
  const step = (moon ? 0.5 : slow ? 10 : 1) * DAY, span = (moon ? 120 : slow ? 365 * 22 : 365 * 5) * DAY;
  const sep = (t: number) => { const d = new Date(t); return eclipticLongitude(BODY[a], d) - eclipticLongitude(BODY[b], d); };
  const out: number[] = [], goals = deg === 0 || deg === 180 ? [deg] : [deg, -deg], t0 = from.getTime();
  const prev = goals.map((g) => wrap(sep(t0) - g));
  for (let t = t0 + step; t <= t0 + span && out.length < count; t += step) {
    const s = sep(t);
    goals.forEach((g, i) => {
      const cur = wrap(s - g), was = prev[i]!;
      if (Math.sign(cur) !== Math.sign(was) && Math.abs(cur - was) < 90) {
        let lo = t - step, hi = t;
        for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (Math.sign(wrap(sep(m) - g)) === Math.sign(was)) lo = m; else hi = m; }
        out.push(hi);
      }
      prev[i] = cur;
    });
  }
  return out.sort((x, y) => x - y).slice(0, count).map((t) => new Date(t).toISOString());
}
