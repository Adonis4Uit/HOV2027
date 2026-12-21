// Personal transits (idea 18): when a planet of today's sky makes an aspect to the member's natal Venus or Sun
// (conjunction, sextile, square, trine, opposition), found day by day and refined to the hour. Server side.
import { eclipticLongitude, type Body } from "@hov/astro";

export const ASPECTS = [0, 60, 90, 120, 180] as const;
export type Aspect = (typeof ASPECTS)[number];
export type Point = "venus" | "sun";
export type MyTransit = { at: string; body: Body; point: Point; aspect: Aspect; now: boolean };
const MOVERS: Body[] = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const H = 3_600_000;
/** Signed distance (−180…180) of a planet from one exact target angle around the natal point. */
const off = (lon: number, natal: number, target: number) => ((((lon - natal - target) % 360) + 540) % 360) - 180;
const targets = (asp: number) => (asp === 0 || asp === 180 ? [asp] : [asp, -asp]);

export function myTransits(natal: Partial<Record<Point, number>>, from = new Date(), days = 45): MyTransit[] {
  const out: MyTransit[] = [];
  const t0 = from.getTime();
  // Each planet's longitude once per day (shared by every point and aspect).
  const L = Object.fromEntries(MOVERS.map((b) => [b, Array.from({ length: days + 1 }, (_, d) => eclipticLongitude(b, new Date(t0 + d * 24 * H)))])) as Record<Body, number[]>;
  for (const [point, lon] of Object.entries(natal) as [Point, number][]) {
    if (typeof lon !== "number" || !Number.isFinite(lon)) continue;
    for (const body of MOVERS) {
      for (const asp of ASPECTS) {
        for (const tg of targets(asp)) {
          let prev = off(L[body][0]!, lon, tg);
          if (Math.abs(prev) < 1) out.push({ at: from.toISOString(), body, point, aspect: asp, now: true });
          for (let d = 1; d <= days; d++) {
            const cur = off(L[body][d]!, lon, tg);
            if (Math.sign(cur) !== Math.sign(prev) && Math.abs(cur - prev) < 20) {
              // Refine to the hour inside the day.
              let lo = t0 + (d - 1) * 24 * H, hi = t0 + d * 24 * H;
              for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (Math.sign(off(eclipticLongitude(body, new Date(m)), lon, tg)) === Math.sign(prev)) lo = m; else hi = m; }
              if (!out.some((x) => x.body === body && x.point === point && x.aspect === asp && Math.abs(Date.parse(x.at) - hi) < 5 * 24 * H)) out.push({ at: new Date(hi).toISOString(), body, point, aspect: asp, now: false });
            }
            prev = cur;
          }
        }
      }
    }
  }
  return out.sort((a, b) => Number(b.now) - Number(a.now) || a.at.localeCompare(b.at));
}
