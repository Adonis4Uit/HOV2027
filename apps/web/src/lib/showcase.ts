/** D5: the showcase. Day 0 = Sunday … 6 = Saturday, hour of Warsaw. */
export type Showcase = { on: boolean; day: number; hour: number };
export const SHOWCASE_DEFAULT: Showcase = { on: false, day: 4, hour: 19 };

const parts = (d: Date) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value])); return { y: +p.year!, m: +p.month!, d: +p.day!, h: +p.hour!, i: +p.minute! }; };
/** The next time that weekday and hour come in Warsaw, summer time included. */
export function nextShowcase(s: Showcase, now = new Date()): Date {
  const w = parts(now);
  for (let add = 0; add <= 7; add++) {
    const wall = Date.UTC(w.y, w.m - 1, w.d + add, s.hour);
    if (new Date(wall).getUTCDay() !== s.day) continue;
    // Two rounds are enough to find the instant that reads as that hour in Warsaw.
    let t = wall; for (let k = 0; k < 2; k++) { const p = parts(new Date(t)); t += wall - Date.UTC(p.y, p.m - 1, p.d, p.h, p.i); }
    if (t > now.getTime() + 60_000) return new Date(t);
  }
  return new Date(now.getTime() + 7 * 86_400_000);
}
