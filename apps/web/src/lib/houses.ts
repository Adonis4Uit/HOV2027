// The twelve astrological houses (pages /astrology/houses): natural sign and planet, the planets passing now through a
// house counted from a chosen sign (whole-sign houses), the Sun's visit. Texts in messages › Houses.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { pathAhead, type PlanetSlug, PLANETS, BODY } from "./planets";
import { skyNow } from "./sky";

export const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
const NATURAL_RULER: Record<Sign, PlanetSlug> = { aries: "mars", taurus: "venus", gemini: "mercury", cancer: "moon", leo: "sun", virgo: "mercury", libra: "venus", scorpio: "mars", sagittarius: "jupiter", capricorn: "saturn", aquarius: "saturn", pisces: "jupiter" };
export const naturalSign = (n: number) => SIGNS[(n - 1) % 12]!;
export const naturalRuler = (n: number) => NATURAL_RULER[naturalSign(n)];
/** The sign on house n for someone whose first house is `from`. */
export const signOfHouse = (from: Sign, n: number) => SIGNS[(SIGNS.indexOf(from) + n - 1) % 12]!;
export const isSign = (s: string | undefined): s is Sign => !!s && (SIGNS as readonly string[]).includes(s);

/** The planets standing now in a sign. */
export function visitors(sign: Sign): { slug: PlanetSlug; degree: number; retro: boolean }[] {
  const sky = skyNow();
  return PLANETS.flatMap((p) => {
    const x = sky.planets.find((q) => q.body === BODY[p])!;
    return x.sign === sign ? [{ slug: p, degree: x.degree, retro: x.retro }] : [];
  });
}

/** When the Sun is in a sign: the current or next visit (start and end). */
export function sunVisit(sign: Sign, now = new Date()): { start: string; end: string } | null {
  const path = pathAhead("sun", new Date(now.getTime() - 32 * 86_400_000), 400);
  const i = path.findIndex((x) => x.sign === sign && Date.parse(path[path.indexOf(x) + 1]?.date ?? "9999") > now.getTime());
  if (i < 0 || !path[i + 1]) return null;
  return { start: path[i]!.date, end: path[i + 1]!.date };
}
