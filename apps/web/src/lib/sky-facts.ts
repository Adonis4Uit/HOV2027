/**
 * The whole birth chart, ready to be read (N71). Worked out in the browser: only signs, degrees, houses and angles go to
 * `/api/sheet`, never the date, the hour or the city.
 */
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { ASPECT_KINDS, ASPECT_ORB, type AspectKind, DEG, pairOf, type PairKey } from "./aspects";
import { type Born, bornAt, placeOf } from "./born";
import type { PlanetSlug } from "./planets";

export const SKY_SEVEN = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
export const SKY_SLOW = ["Uranus", "Neptune", "Pluto"] as const;
export type SkyBody = (typeof SKY_SEVEN)[number] | (typeof SKY_SLOW)[number];
export type SkyPoint = { s: Sign; d: number; h: number | null; r: boolean };
/** Fixed stars near the zodiac or famous since Babylon: ecliptic longitude in the year 2000 (they move by one degree in 72 years). */
export const SKY_STARS = { algol: 56.17, alcyone: 59.99, aldebaran: 69.79, rigel: 76.83, capella: 81.86, betelgeuse: 88.75, sirius: 104.08, canopus: 104.96, castor: 110.24, pollux: 113.22, procyon: 115.79, regulus: 149.83, spica: 203.84, arcturus: 204.23, alphecca: 222.3, antares: 249.76, vega: 285.32, altair: 301.78, fomalhaut: 333.86, deneb: 335.33, markab: 353.49 } as const;
export type StarKey = keyof typeof SKY_STARS;
export type SkyFacts = {
  p: Record<SkyBody, SkyPoint>; asc: { s: Sign; d: number } | null; mc: { s: Sign; d: number } | null;
  aspects: [PairKey, AspectKind, number][]; stars: [StarKey, SkyBody | "asc" | "mc"][];
  /** The Moon changed sign that day and the hour is not known. */ moon2: Sign | null;
};
export type SkyChart = { facts: SkyFacts; /** Longitudes, for the wheel. */ lon: Record<SkyBody, number>; first: number };
const signOf = (l: number) => SIGNS[Math.floor(l / 30) % 12]!, deg = (l: number) => Math.floor(l % 30), far = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

export async function skyChart(b: Born): Promise<SkyChart> {
  const [{ longitudeOf }, { ascendant, midheaven }, place] = await Promise.all([import("@hov/astro/cycles"), import("@hov/astro"), b.time && b.city ? placeOf(b.city.id) : null]);
  const when = bornAt(b), at = (h: number) => new Date(when.getTime() + h * 3_600_000), all = [...SKY_SEVEN, ...SKY_SLOW];
  const lon = Object.fromEntries(all.map((x) => [x, longitudeOf(x, when)])) as Record<SkyBody, number>, asc = place ? ascendant(when, place.latitude, place.longitude) : null, mc = place ? midheaven(when, place.longitude) : null;
  const first = Math.floor((asc ?? lon.Sun) / 30) % 12, house = (l: number) => (asc === null ? null : ((Math.floor(l / 30) - first + 12) % 12) + 1);
  const p = Object.fromEntries(all.map((x) => [x, { s: signOf(lon[x]), d: deg(lon[x]), h: house(lon[x]), r: x !== "Sun" && x !== "Moon" && ((longitudeOf(x, at(12)) - longitudeOf(x, at(-12)) + 540) % 360) - 180 < 0 }])) as SkyFacts["p"];
  const aspects: SkyFacts["aspects"] = [];
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
    const x = SKY_SEVEN[i]!, y = SKY_SEVEN[j]!, pair = pairOf(x.toLowerCase() as PlanetSlug, y.toLowerCase() as PlanetSlug), gap = far(lon[x], lon[y]), kind = ASPECT_KINDS.find((k) => Math.abs(gap - DEG[k]) <= ASPECT_ORB[k]);
    if (pair && kind) aspects.push([pair[0], kind, Math.round(Math.abs(gap - DEG[kind]) * 10) / 10]);
  }
  // A star speaks only when a planet, the Ascendant or the Midheaven stands on it: within a degree.
  const drift = (when.getUTCFullYear() - 2000) * (50.29 / 3600), points: [SkyBody | "asc" | "mc", number][] = [...SKY_SEVEN.map((x) => [x, lon[x]] as [SkyBody, number]), ...(asc === null ? [] : [["asc", asc] as ["asc", number]]), ...(mc === null ? [] : [["mc", mc] as ["mc", number]])];
  const stars = points.flatMap(([k, l]) => { const near = (Object.keys(SKY_STARS) as StarKey[]).map((s) => [s, far(l, (SKY_STARS[s] + drift + 360) % 360)] as [StarKey, number]).filter(([, g]) => g <= 1).sort((a, c) => a[1] - c[1])[0]; return near ? [[near[0], k] as SkyFacts["stars"][number]] : []; });
  const [m0, m1] = b.time ? [0, 0] : [longitudeOf("Moon", at(-12)), longitudeOf("Moon", at(12))], here = p.Moon.s, other = b.time ? here : signOf(m0) !== here ? signOf(m0) : signOf(m1);
  return { lon, first, facts: { p, asc: asc === null ? null : { s: signOf(asc), d: deg(asc) }, mc: mc === null ? null : { s: signOf(mc), d: deg(mc) }, aspects: aspects.sort((a, c) => a[2] - c[2]), stars, moon2: other !== here ? other : null } };
}
