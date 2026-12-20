/**
 * The eclipses 2026–2030 (dates from the NASA eclipse catalogue, greatest eclipse in UTC, rounded to the hour) and the
 * sign where they fall, computed with the house ephemeris: solar = where the Sun (and Moon) is, lunar = where the Moon
 * is (opposite the Sun). Used by /astrology (#eclipses) and the .ics reminders.
 */
import { eclipticLongitude } from "@hov/astro";
import { toZodiac, type Sign } from "@hov/astro/zodiac";

export type EclipseKind = "total-solar" | "annular-solar" | "hybrid-solar" | "partial-solar" | "total-lunar" | "partial-lunar" | "penumbral-lunar";
export type Eclipse = { at: string; kind: EclipseKind; solar: boolean; sign: Sign; degree: number };

const LIST: [string, EclipseKind][] = [
  ["2026-02-17T12:00:00Z", "annular-solar"], ["2026-03-03T11:30:00Z", "total-lunar"], ["2026-08-12T17:45:00Z", "total-solar"], ["2026-08-28T04:15:00Z", "partial-lunar"],
  ["2027-02-06T16:00:00Z", "annular-solar"], ["2027-02-20T23:15:00Z", "penumbral-lunar"], ["2027-07-18T16:00:00Z", "penumbral-lunar"], ["2027-08-02T10:00:00Z", "total-solar"], ["2027-08-17T07:15:00Z", "penumbral-lunar"],
  ["2028-01-12T04:15:00Z", "partial-lunar"], ["2028-01-26T15:00:00Z", "annular-solar"], ["2028-07-06T18:20:00Z", "partial-lunar"], ["2028-07-22T02:55:00Z", "total-solar"], ["2028-12-31T16:50:00Z", "total-lunar"],
  ["2029-01-14T17:15:00Z", "partial-solar"], ["2029-06-12T04:05:00Z", "partial-solar"], ["2029-06-26T03:20:00Z", "total-lunar"], ["2029-07-11T15:35:00Z", "partial-solar"], ["2029-12-05T15:00:00Z", "partial-solar"], ["2029-12-20T22:40:00Z", "total-lunar"],
  ["2030-06-01T06:30:00Z", "annular-solar"], ["2030-06-15T18:35:00Z", "partial-lunar"], ["2030-11-25T06:50:00Z", "total-solar"], ["2030-12-09T22:30:00Z", "penumbral-lunar"],
];

export function eclipses(): Eclipse[] {
  return LIST.map(([at, kind]) => {
    const solar = kind.endsWith("solar");
    const lon = eclipticLongitude(solar ? "Sun" : "Moon", new Date(at));
    const z = toZodiac(lon);
    return { at, kind, solar, sign: z.sign as Sign, degree: Math.floor(z.degree) };
  });
}

/** Upcoming ones (from a little before today, so an eclipse of today still shows). */
export const nextEclipses = (n = 8, now = Date.now()) => eclipses().filter((e) => Date.parse(e.at) > now - 86400_000).slice(0, n);

/** An .ics file with one event per eclipse and a reminder the day before. */
export function eclipseIcs(list: Eclipse[], name: (e: Eclipse) => string, desc: (e: Eclipse) => string): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const now = stamp(new Date());
  const ev = list.map((e) => {
    const day = e.at.slice(0, 10).replace(/-/g, "");
    const next = new Date(Date.parse(`${e.at.slice(0, 10)}T12:00:00Z`) + 86400_000).toISOString().slice(0, 10).replace(/-/g, "");
    return ["BEGIN:VEVENT", `UID:eclipse-${e.at.slice(0, 10)}@houseofvenus.pl`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${esc(name(e))}`, `DESCRIPTION:${esc(desc(e))}`, "URL:https://houseofvenus.pl/astrology#eclipses",
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(name(e))}`, "END:VALARM", "END:VEVENT"].join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//House of Venus//Eclipses//EN", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
}
