// The monthly horoscope by sign (idea 9): computed from the real sky of the month, read through the whole-sign
// houses of each Sun sign. Server side only; the words live in messages (namespace Horoscope), editable in
// Admin › Texts.
import { eclipticLongitude, isRetrograde, moonPhase, nextIngress, toZodiac, type Body } from "@hov/astro";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { eclipses, type Eclipse } from "./eclipses";

const DAY = 86_400_000;
const signAt = (body: Body, d: Date) => toZodiac(eclipticLongitude(body, d)).sign;

export type Lunation = { kind: "new" | "full"; date: string; sign: Sign };
export type MonthIngress = { body: Body; date: string; sign: Sign; back: boolean };
export type MonthRetro = { body: Body; start: string; end: string; sign: Sign };
export type MonthSky = {
  year: number;
  month: number;
  lunations: Lunation[];
  ingresses: MonthIngress[];
  retro: MonthRetro[];
  eclipses: Eclipse[];
  /** Where Venus and Mars stand in the middle of the month. */
  venus: Sign;
  mars: Sign;
  /** The Moon's sign at noon UTC of every day. */
  moonDays: Sign[];
};

/** Every new and full moon whose exact moment falls in the month (bisection on the phase angle). */
function lunations(start: number, end: number): Lunation[] {
  const out: Lunation[] = [];
  for (const [kind, target] of [["new", 0], ["full", 180]] as const) {
    const diff = (t: number) => ((moonPhase(new Date(t)).angle - target + 540) % 360) - 180;
    for (let a = start - DAY; a < end; a += DAY / 2) {
      const b = a + DAY / 2;
      if (diff(a) < 0 && diff(b) >= 0) {
        let lo = a, hi = b;
        while (hi - lo > 60_000) {
          const m = (lo + hi) / 2;
          if (diff(m) < 0) lo = m; else hi = m;
        }
        if (hi >= start && hi < end) out.push({ kind, date: new Date(hi).toISOString(), sign: signAt("Moon", new Date(hi)) });
      }
    }
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}

/** The sky of one month (month 0-11, UTC). */
export function monthSky(year: number, month: number): MonthSky {
  const start = Date.UTC(year, month, 1);
  const end = Date.UTC(year, month + 1, 1);
  const days = Math.round((end - start) / DAY);
  const ing: MonthIngress[] = [];
  for (const body of ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as Body[]) {
    let from = new Date(start);
    for (let k = 0; k < 4; k++) {
      const n = nextIngress(body, from, days + 1);
      if (!n || n.date.getTime() >= end) break;
      const after = new Date(n.date.getTime() + 3_600_000);
      const sign = signAt(body, after);
      const before = signAt(body, new Date(n.date.getTime() - 3_600_000));
      ing.push({ body, date: n.date.toISOString(), sign, back: (SIGNS.indexOf(sign) - SIGNS.indexOf(before) + 12) % 12 === 11 });
      from = after;
    }
  }
  const retro: MonthRetro[] = [];
  for (const body of ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as Body[]) {
    const r = (i: number) => isRetrograde(body, new Date(start + i * DAY + DAY / 2));
    let i = 0;
    while (i < days) {
      if (!r(i)) { i++; continue; }
      let s = i, e = i;
      while (s > -160 && r(s - 1)) s--;
      while (e < days + 160 && r(e + 1)) e++;
      const iso = (x: number) => new Date(start + x * DAY + DAY / 2).toISOString().slice(0, 10);
      retro.push({ body, start: iso(s), end: iso(e + 1), sign: signAt(body, new Date(start + Math.max(s, 0) * DAY + DAY / 2)) });
      i = e + 1;
    }
  }
  const mid = new Date(start + 15 * DAY);
  return {
    year,
    month,
    lunations: lunations(start, end),
    ingresses: ing.sort((a, b) => a.date.localeCompare(b.date)),
    retro,
    eclipses: eclipses().filter((e) => Date.parse(e.at) >= start && Date.parse(e.at) < end),
    venus: signAt("Venus", mid),
    mars: signAt("Mars", mid),
    moonDays: Array.from({ length: days }, (_, d) => signAt("Moon", new Date(start + d * DAY + DAY / 2))),
  };
}

/** Whole-sign house of a sign counted from a Sun sign (1 = the sign itself). */
export const houseOf = (sun: Sign, sign: Sign) => ((SIGNS.indexOf(sign) - SIGNS.indexOf(sun) + 12) % 12) + 1;

/** The days of the month when the Moon walks in the reader's sign or in a sign of the same element (up to 8). */
export function brightDays(sky: MonthSky, sun: Sign): { day: number; own: boolean }[] {
  const out: { day: number; own: boolean }[] = [];
  sky.moonDays.forEach((s, i) => {
    if (s === sun) out.push({ day: i + 1, own: true });
    else if (ELEMENT_OF[s] === ELEMENT_OF[sun]) out.push({ day: i + 1, own: false });
  });
  return out.slice(0, 8);
}

/** «2027-01» → year and month 0-11 (the current month when missing or out of the 24-month window). */
export function parseMonth(m: string | undefined, now = new Date()): { year: number; month: number } {
  const cur = { year: now.getUTCFullYear(), month: now.getUTCMonth() };
  const x = /^(\d{4})-(\d{2})$/.exec(m ?? "");
  if (!x) return cur;
  const year = Number(x[1]), month = Number(x[2]) - 1;
  if (month < 0 || month > 11) return cur;
  const gap = (year - cur.year) * 12 + (month - cur.month);
  return Math.abs(gap) <= 12 ? { year, month } : cur;
}

export const monthKey = (year: number, month: number) => `${year}-${String(month + 1).padStart(2, "0")}`;
export const shiftMonth = (year: number, month: number, by: number) => {
  const d = new Date(Date.UTC(year, month + by, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
};
