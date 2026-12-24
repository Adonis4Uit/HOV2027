import type { Sign } from "@hov/astro/zodiac";
/** The classical ruler of every sign, for the browser (lib/planets.ts loads the whole sky). */
export type Ruler = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn";
export const RULES: Record<Sign, Ruler> = { aries: "Mars", taurus: "Venus", gemini: "Mercury", cancer: "Moon", leo: "Sun", virgo: "Mercury", libra: "Venus", scorpio: "Mars", sagittarius: "Jupiter", capricorn: "Saturn", aquarius: "Saturn", pisces: "Jupiter" };
