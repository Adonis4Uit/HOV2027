// Planetary hours (idea 19): the day from sunrise to sunset and the night from sunset to the next sunrise, each split
// in 12 unequal hours; the first hour of a day belongs to the planet of the weekday, the others follow the Chaldean
// order. Sunrise and sunset with the NOAA approximation (±1–2 min), no dependency; runs in the browser.

export type HourPlanet = "Saturn" | "Jupiter" | "Mars" | "Sun" | "Venus" | "Mercury" | "Moon";
const CHALDEAN: HourPlanet[] = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];
/** Sunday … Saturday. */
const DAY_RULER: HourPlanet[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const rad = Math.PI / 180;

/** Sunrise and sunset (UTC instants) of the calendar day of `date` at a place; null near the poles. */
export function sunTimes(date: Date, lat: number, lon: number): { rise: Date; set: Date } | null {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const n = Math.floor((day - Date.UTC(date.getFullYear(), 0, 0)) / 864e5);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
  if (cosH < -1 || cosH > 1) return null;
  const ha = Math.acos(cosH) / rad;
  const riseMin = 720 - 4 * (lon + ha) - eq;
  const setMin = 720 - 4 * (lon - ha) - eq;
  return { rise: new Date(day + riseMin * 6e4), set: new Date(day + setMin * 6e4) };
}

export type PHour = { n: number; planet: HourPlanet; start: Date; end: Date; day: boolean };

/** The 24 planetary hours that contain `now` (from the sunrise of the planetary day). */
export function planetaryHours(now: Date, lat: number, lon: number): { hours: PHour[]; current: PHour | null; ruler: HourPlanet } | null {
  let base = new Date(now);
  let t = sunTimes(base, lat, lon);
  if (!t) return null;
  // Before today's sunrise the planetary day is still yesterday's.
  if (now < t.rise) { base = new Date(now.getTime() - 864e5); t = sunTimes(base, lat, lon); if (!t) return null; }
  const next = sunTimes(new Date(base.getTime() + 864e5), lat, lon);
  if (!next) return null;
  const ruler = DAY_RULER[base.getDay()]!;
  const first = CHALDEAN.indexOf(ruler);
  const dayLen = (t.set.getTime() - t.rise.getTime()) / 12;
  const nightLen = (next.rise.getTime() - t.set.getTime()) / 12;
  const hours: PHour[] = Array.from({ length: 24 }, (_, i) => {
    const isDay = i < 12;
    const start = isDay ? t!.rise.getTime() + i * dayLen : t!.set.getTime() + (i - 12) * nightLen;
    const end = start + (isDay ? dayLen : nightLen);
    return { n: i + 1, planet: CHALDEAN[(first + i) % 7]!, start: new Date(start), end: new Date(end), day: isDay };
  });
  return { hours, current: hours.find((h) => now >= h.start && now < h.end) ?? null, ruler };
}
