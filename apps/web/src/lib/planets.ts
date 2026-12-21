// The seven classical planets of the house: slug, glyph, colours, the signs they rule (pages /astrology/planets).
// Texts live in messages › Planets (editable in Admin › Texts).
import { eclipticLongitude, nextIngress, toZodiac, type Body } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";

export const PLANETS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"] as const;
export type PlanetSlug = (typeof PLANETS)[number];
export const BODY: Record<PlanetSlug, Body> = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn" };
export const GLYPH: Record<PlanetSlug, string> = { sun: "☉", moon: "☽", mercury: "☿", venus: "♀", mars: "♂", jupiter: "♃", saturn: "♄" };
export const RULES: Record<PlanetSlug, Sign[]> = { sun: ["leo"], moon: ["cancer"], mercury: ["gemini", "virgo"], venus: ["taurus", "libra"], mars: ["aries", "scorpio"], jupiter: ["sagittarius", "pisces"], saturn: ["capricorn", "aquarius"] };
export const COLOURS: Record<PlanetSlug, [string, string, string]> = {
  sun: ["#E8B547", "#F3D58A", "#B9772A"],
  moon: ["#E9E6F0", "#B7BCD6", "#6E7896"],
  mercury: ["#9FB7A8", "#D9D2B4", "#5E7D8C"],
  venus: ["#E7A6B4", "#C6A15B", "#7A2E4A"],
  mars: ["#B4442F", "#E07A4E", "#3B1414"],
  jupiter: ["#6C4A9E", "#C6A15B", "#2E2350"],
  saturn: ["#2B2B30", "#7D7A70", "#C9C2B0"],
};
export const isPlanet = (s: string): s is PlanetSlug => (PLANETS as readonly string[]).includes(s);

/** The sign changes of a planet in the next `days` days (the Moon: none, it changes every two days). */
export function pathAhead(slug: PlanetSlug, from = new Date(), days = 365): { date: string; sign: Sign }[] {
  if (slug === "moon") return [];
  const body = BODY[slug];
  const out: { date: string; sign: Sign }[] = [];
  const end = from.getTime() + days * 86_400_000;
  let at = from;
  for (let i = 0; i < 16; i++) {
    const n = nextIngress(body, at, Math.ceil((end - at.getTime()) / 86_400_000) + 1);
    if (!n || n.date.getTime() > end) break;
    const after = new Date(n.date.getTime() + 3_600_000);
    out.push({ date: n.date.toISOString(), sign: toZodiac(eclipticLongitude(body, after)).sign });
    at = after;
  }
  return out;
}

/** Orbit radius in AU (for the phase seen from the Earth). */
const ORBIT: Partial<Record<PlanetSlug, number>> = { mercury: 0.387, venus: 0.723, mars: 1.524, jupiter: 5.203, saturn: 9.537 };
/**
 * How the Sun lights a planet today, as seen from the Earth: `phase` 0° = fully lit, 180° = dark; `east` = the planet is
 * east of the Sun (evening sky), so its lit side faces right. Worked out from the geocentric longitudes only (law of
 * sines in the Sun–Earth–planet triangle; for Mercury and Venus, whether the elongation grows or shrinks tells the far
 * side from the near side). Good enough for a picture, not for an almanac.
 */
export function planetLight(slug: PlanetSlug, date = new Date()): { phase: number; east: boolean } {
  if (slug === "sun") return { phase: 0, east: true };
  const elong = (d: Date) => { const e = ((eclipticLongitude(BODY[slug], d) - eclipticLongitude("Sun", d)) % 360 + 540) % 360 - 180; return e; };
  const e = elong(date);
  const east = e > 0;
  const ae = Math.abs(e);
  if (slug === "moon") return { phase: 180 - ae, east };
  const r = ORBIT[slug] ?? 1;
  const base = (Math.asin(Math.min(1, Math.sin((ae * Math.PI) / 180) / r)) * 180) / Math.PI;
  if (r > 1) return { phase: base, east };
  const growing = Math.abs(elong(new Date(date.getTime() + 86_400_000))) > ae;
  const far = (east && growing) || (!east && !growing);
  return { phase: far ? base : 180 - base, east };
}
