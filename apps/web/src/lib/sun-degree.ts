import { SIGNS, type Sign } from "@hov/astro/zodiac";

/** The 360 degrees of the Sun (H20): 1–30 of Aries … 1–30 of Pisces. A degree has a step (1–30), a decan (ten degrees, coloured by a sign of the same element) and a small voice (the twelfth part, two and a half degrees each). */
export type SunDegree = { n: number; sign: Sign; deg: number; decan: Sign; decanN: 1 | 2 | 3; voice: Sign };
export const degreeOf = (lon: number) => Math.floor(((lon % 360) + 360) % 360) + 1;
export function sunDegree(n: number): SunDegree {
  const i = Math.min(359, Math.max(0, Math.round(n) - 1)), s = Math.floor(i / 30), d = i % 30, dec = Math.floor(d / 10);
  return { n: i + 1, sign: SIGNS[s]!, deg: d + 1, decan: SIGNS[(s + dec * 4) % 12]!, decanN: (dec + 1) as 1 | 2 | 3, voice: SIGNS[(s + Math.floor((d + 0.5) / 2.5)) % 12]! };
}
