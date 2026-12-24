import { DateTime } from "luxon";
import { ascendant, type Body, eclipticLongitude, midheaven } from "./ephemeris.js";
import { ELEMENT_OF, type Element, RULER_OF, SIGNS, type Sign, toZodiac } from "./zodiac.js";

/** The style portrait: Ascendant, Venus and Midheaven in front, Moon, Mars and Sun behind, also when the time of birth is known only roughly or not at all. */
export interface PortraitInput {
  /** YYYY-MM-DD, local. */
  date: string;
  /** HH:mm, local; omit when unknown. */
  time?: string;
  /** The part of the day, when only that is known (hours, 0–24). */
  from?: number;
  to?: number;
  /** Omit when the city is unknown: then no Ascendant and no Midheaven. */
  place?: { timeZone: string; latitude: number; longitude: number };
}
export interface PortraitPoint { sign: Sign; degree: number; house: number | null; /** Not sure without the time: it enters another sign inside the known window. */ turns: { at: string; to: Sign } | null }
/** A stretch of the day with one rising sign. */
export interface RisingWindow { sign: Sign; from: string; to: string; mc: Sign }
export interface Portrait {
  exact: boolean;
  points: Record<Body, PortraitPoint>;
  ascendant: { sign: Sign; degree: number } | null;
  midheaven: { sign: Sign; degree: number } | null;
  /** The rising signs possible in the window, in order (only with a place and without an exact time). */
  options: RisingWindow[];
  /** The planet that rules the Ascendant, and the planets in the first house (whole signs). */
  ruler: Body | null;
  first: Body[];
  element: Element;
  /** What touches Venus closely, the nearest first (Uranus, Neptune and Pluto too). */
  venus: { body: string; type: "conjunction" | "sextile" | "square" | "trine" | "opposition"; orb: number }[];
}

const BODIES: Body[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const WEIGHT: Partial<Record<Body, number>> = { Venus: 3, Sun: 2, Moon: 2 };
const houseOf = (s: Sign, asc: Sign) => ((SIGNS.indexOf(s) - SIGNS.indexOf(asc) + 12) % 12) + 1;

export function computePortrait(q: PortraitInput): Portrait {
  const zone = q.place?.timeZone ?? "UTC", day = DateTime.fromISO(`${q.date}T00:00`, { zone });
  if (!day.isValid) throw new Error("Invalid birth date or zone");
  const a = q.time ? 0 : Math.max(0, Math.min(23, q.from ?? 0)), b = q.time ? 0 : Math.max(a + 1, Math.min(24, q.to ?? 24));
  const start = q.time ? DateTime.fromISO(`${q.date}T${q.time}`, { zone }) : day.set({ hour: a }), end = q.time ? start : b === 24 ? day.plus({ days: 1 }) : day.set({ hour: b });
  if (!start.isValid) throw new Error("Invalid birth time");
  const exact = Boolean(q.time && q.place), t0 = start.toMillis(), t1 = end.toMillis(), when = new Date((t0 + t1) / 2);
  const clock = (ms: number) => DateTime.fromMillis(ms, { zone }).toFormat("HH:mm");
  // The minute in which a sign changes between two moments that have different signs.
  const turn = (sign: (d: Date) => Sign, lo: number, hi: number) => { const s = sign(new Date(lo)); while (hi - lo > 60_000) { const m = (lo + hi) / 2; if (sign(new Date(m)) === s) lo = m; else hi = m; } return hi; };

  const asc = exact ? toZodiac(ascendant(when, q.place!.latitude, q.place!.longitude)) : null, mc = exact ? toZodiac(midheaven(when, q.place!.longitude)) : null;
  const points = Object.fromEntries(BODIES.map((body) => {
    const sign = (d: Date) => toZodiac(eclipticLongitude(body, d)).sign, z = toZodiac(eclipticLongitude(body, when));
    // Without a time the window is the known part of the day; without a place it is the day in UTC, a little wider than any local day.
    const lo = q.time && !q.place ? t0 - 12 * 3600_000 : t0 - (q.place ? 0 : 12 * 3600_000), hi = q.time && !q.place ? t0 + 12 * 3600_000 : t1 + (q.place ? 0 : 12 * 3600_000);
    const other = !exact && sign(new Date(lo)) !== sign(new Date(hi)) ? turn(sign, lo, hi) : 0;
    const to = other ? (other > when.getTime() ? sign(new Date(hi)) : sign(new Date(lo))) : null;
    return [body, { sign: z.sign, degree: z.degree, house: asc ? houseOf(z.sign, asc.sign) : null, turns: other && to ? { at: q.place ? clock(other) : "", to } : null }];
  })) as Record<Body, PortraitPoint>;

  const options: RisingWindow[] = [];
  if (!exact && q.place) {
    const { latitude, longitude } = q.place, sign = (d: Date) => toZodiac(ascendant(d, latitude, longitude)).sign, step = 4 * 60_000;
    let from = t0, now = sign(new Date(t0));
    const add = (to: number) => options.push({ sign: now, from: clock(from), to: clock(to), mc: toZodiac(midheaven(new Date((from + to) / 2), longitude)).sign });
    for (let t = t0 + step; t <= t1; t += step) { const s = sign(new Date(t)); if (s === now) continue; const m = turn(sign, t - step, t); add(m); from = m; now = s; }
    if (t1 - from > 60_000) add(t1);
  }
  const vl = eclipticLongitude("Venus", when), ASPECTS = [["conjunction", 0, 7], ["sextile", 60, 4], ["square", 90, 6], ["trine", 120, 6], ["opposition", 180, 7]] as const;
  const venus = (["Sun", "Moon", "Mercury", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] as unknown as Body[])
    // Without the time the Moon may be anywhere in thirteen degrees: left out.
    .filter((b) => b !== "Moon" || Boolean(q.time)).flatMap((body) => { const d = Math.abs(((eclipticLongitude(body, when) - vl + 540) % 360) - 180); return ASPECTS.filter(([, angle, orb]) => Math.abs(d - angle) <= orb).map(([type, angle]) => ({ body: body as string, type, orb: Math.round(Math.abs(d - angle) * 10) / 10 })); }).sort((x, y) => x.orb - y.orb);
  const score: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  for (const body of BODIES) score[ELEMENT_OF[points[body].sign]] += WEIGHT[body] ?? 1;
  if (asc) score[ELEMENT_OF[asc.sign]] += 3;
  if (mc) score[ELEMENT_OF[mc.sign]] += 1;
  const element = (Object.keys(score) as Element[]).reduce((x, e) => (score[e] > score[x] ? e : x), ELEMENT_OF[points.Venus.sign]);
  return {
    exact, points, options, element, venus,
    ascendant: asc && { sign: asc.sign, degree: asc.degree }, midheaven: mc && { sign: mc.sign, degree: mc.degree },
    ruler: asc ? RULER_OF[asc.sign] : null, first: asc ? BODIES.filter((x) => points[x].house === 1) : [],
  };
}
