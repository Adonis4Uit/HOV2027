import { DateTime } from "luxon";
import { ascendant, eclipticLongitude } from "./ephemeris.js";
import { ELEMENT_OF, type Element, type ZodiacPosition, toZodiac } from "./zodiac.js";

export interface BirthInput {
  /** Local civil date, YYYY-MM-DD. */
  date: string;
  /** Local civil time, HH:mm. Omit when the birth time is unknown. */
  time?: string;
  /** IANA time zone of the birthplace, e.g. "Europe/Warsaw" (handles historical DST). */
  timeZone: string;
  latitude: number;
  longitude: number;
}

export interface AstroChart {
  utc: string;
  timeKnown: boolean;
  sun: ZodiacPosition;
  moon: ZodiacPosition;
  venus: ZodiacPosition;
  /** How you speak through clothes: details, prints, accessories. */
  mercury?: ZodiacPosition;
  /** How you move: cut, energy, attitude. */
  mars?: ZodiacPosition;
  /** null when the birth time is unknown. */
  ascendant: ZodiacPosition | null;
  dominantElement: Element;
  elementScores: Record<Element, number>;
  /** True when time is unknown and the Moon changes sign during that day. */
  moonUncertain: boolean;
}

/** Weights used to find the dominant element. Venus leads: this is a style chart. */
const WEIGHTS = { venus: 3, ascendant: 2, sun: 2, moon: 1 } as const;

export function computeChart(input: BirthInput): AstroChart {
  const timeKnown = Boolean(input.time);
  const local = DateTime.fromISO(`${input.date}T${input.time ?? "12:00"}`, { zone: input.timeZone });
  if (!local.isValid) throw new Error(`Invalid birth date/time or zone: ${local.invalidExplanation}`);
  const when = local.toUTC().toJSDate();

  const sun = toZodiac(eclipticLongitude("Sun", when));
  const moon = toZodiac(eclipticLongitude("Moon", when));
  const venus = toZodiac(eclipticLongitude("Venus", when));
  const mercury = toZodiac(eclipticLongitude("Mercury", when));
  const mars = toZodiac(eclipticLongitude("Mars", when));
  const asc = timeKnown ? toZodiac(ascendant(when, input.latitude, input.longitude)) : null;

  let moonUncertain = false;
  if (!timeKnown) {
    const dayStart = local.startOf("day").toUTC().toJSDate();
    const dayEnd = local.endOf("day").toUTC().toJSDate();
    moonUncertain =
      toZodiac(eclipticLongitude("Moon", dayStart)).sign !== toZodiac(eclipticLongitude("Moon", dayEnd)).sign;
  }

  const elementScores: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  elementScores[ELEMENT_OF[venus.sign]] += WEIGHTS.venus;
  elementScores[ELEMENT_OF[sun.sign]] += WEIGHTS.sun;
  elementScores[ELEMENT_OF[moon.sign]] += WEIGHTS.moon;
  if (asc) elementScores[ELEMENT_OF[asc.sign]] += WEIGHTS.ascendant;
  // Ties resolve toward Venus's element.
  const dominantElement = (Object.keys(elementScores) as Element[]).reduce((best, el) =>
    elementScores[el] > elementScores[best] ? el : best, ELEMENT_OF[venus.sign]);

  return {
    utc: when.toISOString(),
    timeKnown,
    sun, moon, venus, mercury, mars,
    ascendant: asc,
    dominantElement,
    elementScores,
    moonUncertain,
  };
}
