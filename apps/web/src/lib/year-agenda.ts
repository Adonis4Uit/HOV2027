import { eclipticLongitude, moonPhase } from "@hov/astro";
import { signAt } from "./born";
import type { Sign } from "@hov/astro/zodiac";
import { yearOf } from "./matrix-pro";
import { arcana, personalCycles } from "./numerology";

/** G36: a year month by month: personal number, arcanum, Moons and the number of every day. Pure functions, in the time of the visitor. */
export type MoonDay = { d: number; q: 0 | 1 | 2 | 3; at: Date; sign: Sign };
export type AgendaMonth = { m: number; n: number; arc: number; first: number; days: number[]; moons: MoonDay[] };
/** Every quarter of the Moon between two moments, found to the minute. */
export function quarters(from: Date, to: Date): { q: 0 | 1 | 2 | 3; at: Date }[] {
  const out: { q: 0 | 1 | 2 | 3; at: Date }[] = [], H = 3_600_000, a = (t: number) => moonPhase(new Date(t)).angle, step = 12 * H;
  for (let t = +from, was = a(t); t < +to; t += step) {
    const next = a(t + step), k = Math.floor(next / 90) as 0 | 1 | 2 | 3;
    if (k !== Math.floor(was / 90)) { let lo = t, hi = t + step; const goal = k * 90; while (hi - lo > 30_000) { const mid = (lo + hi) / 2, d = (a(mid) - goal + 540) % 360 - 180; if (d < 0) lo = mid; else hi = mid; } out.push({ q: k, at: new Date(Math.round(hi / 60_000) * 60_000) }); }
    was = next;
  }
  return out.filter((x) => x.at >= from && x.at < to);
}
export function agendaOf(birth: string, year: number): AgendaMonth[] {
  const qs = quarters(new Date(year, 0, 1), new Date(year + 1, 0, 1)), base = yearOf(birth, year);
  return Array.from({ length: 12 }, (_, m) => {
    const len = new Date(year, m + 1, 0).getDate();
    return { m, n: personalCycles(birth, new Date(year, m, 15)).month, arc: arcana(base + m + 1), first: (new Date(year, m, 1).getDay() + 6) % 7, days: Array.from({ length: len }, (_, i) => personalCycles(birth, new Date(year, m, i + 1, 12)).day), moons: qs.filter((x) => x.at.getMonth() === m).map((x) => ({ d: x.at.getDate(), q: x.q, at: x.at, sign: signAt(eclipticLongitude("Moon", x.at)) })) };
  });
}
