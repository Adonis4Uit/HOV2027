// The 21 pairs of planets and the angles they can really make (idea 21): 94 pages, those of Venus first. The texts are in the
// messages (Aspects.p.<pair>: m together, e easy, t tense, w how to wear it) and can be edited in Admin › Texts.
import type { PlanetSlug } from "./planets";

export const ASPECT_KINDS = ["conjunction", "sextile", "square", "trine", "opposition"] as const;
export type AspectKind = (typeof ASPECT_KINDS)[number];
export const DEG: Record<AspectKind, number> = { conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180 };
export const ASPECT_ORB: Record<AspectKind, number> = { conjunction: 8, sextile: 5, square: 7, trine: 7, opposition: 8 };
/** Message key, then the two planets in the order they are named (Venus always first). */
export const PAIRS = [
  ["venusMars", "venus", "mars"], ["moonVenus", "venus", "moon"], ["sunVenus", "venus", "sun"], ["mercuryVenus", "venus", "mercury"], ["venusJupiter", "venus", "jupiter"], ["venusSaturn", "venus", "saturn"],
  ["sunMoon", "sun", "moon"], ["sunMercury", "sun", "mercury"], ["sunMars", "sun", "mars"], ["sunJupiter", "sun", "jupiter"], ["sunSaturn", "sun", "saturn"],
  ["moonMercury", "moon", "mercury"], ["moonMars", "moon", "mars"], ["moonJupiter", "moon", "jupiter"], ["moonSaturn", "moon", "saturn"],
  ["mercuryMars", "mercury", "mars"], ["mercuryJupiter", "mercury", "jupiter"], ["mercurySaturn", "mercury", "saturn"],
  ["marsJupiter", "mars", "jupiter"], ["marsSaturn", "mars", "saturn"], ["jupiterSaturn", "jupiter", "saturn"],
] as const satisfies readonly (readonly [string, PlanetSlug, PlanetSlug])[];
export type PairKey = (typeof PAIRS)[number][0];
/** Mercury and Venus never go far from the Sun as seen from the Earth: only some angles exist. */
export const kindsOf = (k: PairKey): AspectKind[] => (k === "sunVenus" || k === "sunMercury" ? ["conjunction"] : k === "mercuryVenus" ? ["conjunction", "sextile"] : [...ASPECT_KINDS]);
export const pairOf = (a: PlanetSlug, b: PlanetSlug) => PAIRS.find(([, x, y]) => (x === a && y === b) || (x === b && y === a)) ?? null;
export const aspectSlug = (k: PairKey, kind: AspectKind) => { const p = PAIRS.find((x) => x[0] === k)!; return `${p[1]}-${p[2]}-${kind}`; };
export const readSlug = (s: string) => { for (const p of PAIRS) for (const kind of kindsOf(p[0])) if (s === `${p[1]}-${p[2]}-${kind}`) return { key: p[0], a: p[1] as PlanetSlug, b: p[2] as PlanetSlug, kind }; return null; };
export const allAspects = () => PAIRS.flatMap(([k]) => kindsOf(k).map((kind) => aspectSlug(k, kind)));
/** Which text tells the meaning: together, easy or tense. */
export const toneOf = (kind: AspectKind): "m" | "e" | "t" => (kind === "conjunction" ? "m" : kind === "sextile" || kind === "trine" ? "e" : "t");
