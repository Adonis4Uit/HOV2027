export const SIGNS = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
] as const;
export type Sign = (typeof SIGNS)[number];

export type Element = "fire" | "earth" | "air" | "water";
export const ELEMENT_OF: Record<Sign, Element> = {
  aries: "fire", leo: "fire", sagittarius: "fire",
  taurus: "earth", virgo: "earth", capricorn: "earth",
  gemini: "air", libra: "air", aquarius: "air",
  cancer: "water", scorpio: "water", pisces: "water",
};

export interface ZodiacPosition {
  /** Tropical ecliptic longitude, 0–360°. */
  longitude: number;
  sign: Sign;
  /** Degrees within the sign, 0–30. */
  degree: number;
  /** 1, 2 or 3 (0–10°, 10–20°, 20–30°). */
  decan: 1 | 2 | 3;
}

export const norm360 = (x: number) => ((x % 360) + 360) % 360;

export function toZodiac(longitude: number): ZodiacPosition {
  const lon = norm360(longitude);
  const idx = Math.floor(lon / 30);
  const degree = lon - idx * 30;
  return {
    longitude: lon,
    sign: SIGNS[idx] as Sign,
    degree,
    decan: (Math.min(2, Math.floor(degree / 10)) + 1) as 1 | 2 | 3,
  };
}

/** The traditional ruler of each sign (chart ruler = ruler of the Ascendant). */
export const RULER_OF: Record<Sign, "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn"> = {
  aries: "Mars", taurus: "Venus", gemini: "Mercury", cancer: "Moon", leo: "Sun", virgo: "Mercury",
  libra: "Venus", scorpio: "Mars", sagittarius: "Jupiter", capricorn: "Saturn", aquarius: "Saturn", pisces: "Jupiter",
};
