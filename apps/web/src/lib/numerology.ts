/**
 * Numbers behind the house: the Destiny Matrix (22 arcana, from the birth date) and
 * Pythagorean numerology (life path, name numbers, personal year). Pure functions,
 * shared by the free pages, the account and the paid readings.
 */

const digits = (n: number) => String(Math.abs(n)).split("").reduce((s, d) => s + Number(d), 0);

/** Matrix rule: any value above 22 is replaced by the sum of its digits. */
export function arcana(n: number): number {
  let v = n;
  while (v > 22) v = digits(v);
  return v === 0 ? 22 : v;
}

/** Numerology rule: reduce to one digit, keeping the master numbers 11, 22 and 33. */
export function reduce(n: number, keepMasters = true): number {
  let v = n;
  while (v > 9 && !(keepMasters && (v === 11 || v === 22 || v === 33))) v = digits(v);
  return v;
}

export type MatrixPointKey =
  | "personality" | "talent" | "material" | "karmic" | "core"
  | "fatherAncestry" | "motherAncestry" | "fatherKarma" | "motherKarma"
  | "love" | "money" | "sky" | "earth" | "personal" | "male" | "female" | "social" | "spiritual";

export type Matrix = Record<MatrixPointKey, number>;

/**
 * The octagram from a birth date (YYYY-MM-DD).
 * A personality (day) · B talent (month) · C material (year) · D karmic tail · E core.
 * F–I are the ancestral corners; purposes are read from the lines through them.
 */
export function destinyMatrix(date: string): Matrix {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const A = arcana(d);
  const B = arcana(m);
  const C = arcana(digits(y));
  const D = arcana(A + B + C);
  const E = arcana(A + B + C + D);
  const F = arcana(A + B);
  const G = arcana(B + C);
  const H = arcana(C + D);
  const I = arcana(D + A);
  // The love and money line: the points next to the centre on D and C, their sum (the balance), then each point + the balance.
  // Same numbers as matrixPro() in lib/matrix-pro.ts (checked for every day from 1930 to 2030, scripts/check-matrix.ts).
  const de = arcana(D + E);
  const ce = arcana(C + E);
  const balance = arcana(ce + de);
  const sky = arcana(B + D);
  const earth = arcana(A + C);
  const personal = arcana(sky + earth);
  const male = arcana(F + H);
  const female = arcana(G + I);
  const social = arcana(male + female);
  return {
    personality: A,
    talent: B,
    material: C,
    karmic: D,
    core: E,
    fatherAncestry: F,
    motherAncestry: G,
    fatherKarma: H,
    motherKarma: I,
    love: arcana(de + balance),
    money: arcana(ce + balance),
    sky,
    earth,
    personal,
    male,
    female,
    social,
    spiritual: arcana(personal + social),
  };
}

export const LETTER: Record<string, number> = Object.fromEntries(
  "abcdefghijklmnopqrstuvwxyz".split("").map((c, i) => [c, (i % 9) + 1]),
);
export const VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);

/** Letters only, accents folded (ą→a, ł→l, è→e). */
export function letters(name: string) {
  return name
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z]/g, "");
}

export type Numerology = {
  lifePath: number;
  birthday: number;
  expression: number | null;
  soulUrge: number | null;
  personality: number | null;
  personalYear: number;
  venusResonance: number;
};

/** Pythagorean numbers from a birth date and (optionally) the full birth name. */
export function numerology(date: string, name?: string | null, now = new Date()): Numerology {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const lifePath = reduce(reduce(y) + reduce(m) + reduce(d));
  const l = name ? letters(name) : "";
  const sum = (pick: (c: string) => boolean) => [...l].filter(pick).reduce((s, c) => s + (LETTER[c] ?? 0), 0);
  const expression = l ? reduce(sum(() => true)) : null;
  const soulUrge = l ? reduce(sum((c) => VOWELS.has(c))) : null;
  const personality = l ? reduce(sum((c) => !VOWELS.has(c))) : null;
  const personalYear = reduce(reduce(d) + reduce(m) + reduce(now.getFullYear()), false);
  // Six is Venus's number: how close the life path sits to it on the 1–9 circle (1 = closest).
  const lp = reduce(lifePath, false);
  const dist = Math.min(Math.abs(lp - 6), 9 - Math.abs(lp - 6));
  return { lifePath, birthday: reduce(d), expression, soulUrge, personality, personalYear, venusResonance: 5 - dist };
}

/** The ruling planet of each single digit in classical numerology (6 belongs to Venus). */
export const NUMBER_PLANET: Record<number, string> = {
  1: "sun", 2: "moon", 3: "jupiter", 4: "uranus", 5: "mercury", 6: "venus", 7: "neptune", 8: "saturn", 9: "mars",
  11: "moon", 22: "uranus", 33: "venus",
};

/** Zodiac sign → its traditional number (the sign's ruler's number). */
export const SIGN_NUMBER: Record<string, number> = {
  aries: 9, taurus: 6, gemini: 5, cancer: 2, leo: 1, virgo: 5,
  libra: 6, scorpio: 9, sagittarius: 3, capricorn: 8, aquarius: 4, pisces: 7,
};

/** The universal day number: every digit of today's date, reduced (masters kept). */
export function dayNumber(now = new Date()): number {
  const s = `${now.getFullYear()}${now.getMonth() + 1}${now.getDate()}`;
  return reduce([...s].reduce((a, d) => a + Number(d), 0));
}

/** Matrix forecast: the arcanum that colours a given year for a birth date (day + month + that year). */
export function yearArcanum(date: string, year: number): number {
  const [, m, d] = date.split("-").map(Number) as [number, number, number];
  return arcana(arcana(d) + arcana(m) + arcana(digits(year)));
}

/** Personal year, month and day (single digits) for a birth date on a given day. */
export function personalCycles(date: string, on = new Date()) {
  const [, m, d] = date.split("-").map(Number) as [number, number, number];
  const year = reduce(reduce(d) + reduce(m) + reduce(on.getFullYear()), false);
  const month = reduce(year + on.getMonth() + 1, false);
  const day = reduce(month + on.getDate(), false);
  return { year, month, day };
}

/** How two single-digit numbers sit together: same, natural friends, a useful challenge, or neutral. */
export function numberBond(a: number, b: number): "same" | "friends" | "challenge" | "neutral" {
  const x = reduce(a, false), y = reduce(b, false);
  if (x === y) return "same";
  const groups = [[1, 5, 7], [2, 4, 8], [3, 6, 9]];
  if (groups.some((g) => g.includes(x) && g.includes(y))) return "friends";
  if (Math.abs(x - y) === 1 || x + y === 10) return "challenge";
  return "neutral";
}

export type Peak = { n: number; test: number; from: number; to: number | null };
/**
 * The four peaks (pinnacles) of a life and the test of each one, with the ages. The first ends at 36 minus the life path,
 * the two after it last nine years each, the last goes on. Peaks keep the master numbers, tests never do (0 = no test).
 */
export function lifePeaks(date: string): Peak[] {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const M = reduce(m, false), D = reduce(d, false), Y = reduce(y, false);
  const a = reduce(M + D), b = reduce(D + Y), end = 36 - reduce(numerology(date).lifePath, false);
  const c1 = Math.abs(M - D), c2 = Math.abs(D - Y);
  return [
    { n: a, test: c1, from: 0, to: end },
    { n: b, test: c2, from: end + 1, to: end + 9 },
    { n: reduce(a + b), test: Math.abs(c1 - c2), from: end + 10, to: end + 18 },
    { n: reduce(M + Y), test: Math.abs(M - Y), from: end + 19, to: null },
  ];
}

/** Whole years between a birth date and a day. */
export function ageOn(date: string, now: Date): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0);
}

/** What each number is good for, when a date is chosen (sign a paper, travel, marry, begin, move house, show oneself). */
export const DATE_AIMS = { sign: [4, 8, 1], trip: [5, 3, 9], love: [6, 2, 9], begin: [1, 3, 8], home: [4, 6, 2], show: [3, 1, 8] } as const;
export type DateAim = keyof typeof DATE_AIMS;
export type GoodDate = { date: Date; day: number; mine: number | null; score: number };
/** The days that fit an aim in the next `span` days: the number of the day and, with a birth date, the personal day (which counts more). */
export function goodDates(aim: DateAim, from: Date, birth?: string | null, span = 60): GoodDate[] {
  const good = DATE_AIMS[aim] as readonly number[], w = (n: number, k: number) => { const i = good.indexOf(n); return i < 0 ? 0 : (3 - i) * k; };
  return Array.from({ length: span }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i + 1, 12);
    const day = reduce(reduce(d.getDate(), false) + reduce(d.getMonth() + 1, false) + reduce(d.getFullYear(), false), false), mine = birth ? personalCycles(birth, d).day : null;
    return { date: d, day, mine, score: w(day, 1) + (mine ? w(mine, 1.5) : 0) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || +a.date - +b.date);
}
