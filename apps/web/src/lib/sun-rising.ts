import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";

/** N57: the Sun and the Ascendant together, 144 pairs. The address is «sun-ascendant»: sagittarius-cancer. */
export const pairSlug = (sun: Sign, rising: Sign) => `${sun}-${rising}`;
export function pairOf(slug: string): { sun: Sign; rising: Sign } | null {
  const [a, b, c] = slug.split("-"), ok = (x?: string): x is Sign => (SIGNS as readonly string[]).includes(x ?? "");
  return !c && ok(a) && ok(b) ? { sun: a, rising: b } : null;
}
export const allPairs = () => SIGNS.flatMap((s) => SIGNS.map((r) => pairSlug(s, r)));
/** How far apart they stand: 0 the same sign … 6 opposite. */
export const apart = (a: Sign, b: Sign) => { const d = Math.abs(SIGNS.indexOf(a) - SIGNS.indexOf(b)); return Math.min(d, 12 - d); };
/** The house of the Sun with this Ascendant (whole signs). */
export const sunHouse = (sun: Sign, rising: Sign) => ((SIGNS.indexOf(sun) - SIGNS.indexOf(rising) + 12) % 12) + 1;
/** The three tens of degrees of a sign belong to the three signs of its element, starting from itself. */
export const decanSign = (sign: Sign, n: number): Sign => SIGNS[(SIGNS.indexOf(sign) + n * 4) % 12]!;
/** Who has more allies among Sun, Moon, Mercury, Venus and Mars, counted by element. */
export function balance(sun: Sign, rising: Sign, bodies: Sign[]): { who: "sun" | "rising" | "even" | "same"; n: number } {
  const many = (s: Sign) => bodies.filter((x) => ELEMENT_OF[x] === ELEMENT_OF[s]).length, a = many(sun), b = many(rising);
  if (ELEMENT_OF[sun] === ELEMENT_OF[rising]) return { who: "same", n: a };
  // The Sun is always one of its own five; the Ascendant starts with none, so one of difference is a draw.
  return a > b + 1 ? { who: "sun", n: a } : b > a - 1 ? { who: "rising", n: b } : { who: "even", n: a };
}
