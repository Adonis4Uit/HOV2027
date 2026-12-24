import * as A from "astronomy-engine";
import { norm360 } from "./zodiac.js";

export type Body = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn";

/**
 * Apparent geocentric tropical longitude (true ecliptic and equinox of date),
 * which is the frame Western astrology uses.
 */
export function eclipticLongitude(body: Body, date: Date): number {
  const time = A.MakeTime(date);
  const eqj = A.GeoVector(A.Body[body], time, true);
  const ect = A.RotateVector(A.Rotation_EQJ_ECT(time), eqj);
  return norm360(A.SphereFromVector(ect).lon);
}

/**
 * Ascendant: the ecliptic degree rising on the eastern horizon.
 * latitude/longitude in degrees (east positive).
 */
export function ascendant(date: Date, latitude: number, longitude: number): number {
  const time = A.MakeTime(date);
  const gast = A.SiderealTime(time); // hours
  const ramc = norm360(gast * 15 + longitude) * (Math.PI / 180);
  const eps = A.e_tilt(time).tobl * (Math.PI / 180); // true obliquity
  const phi = latitude * (Math.PI / 180);
  const asc = Math.atan2(
    Math.cos(ramc),
    -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)),
  );
  return norm360(asc * (180 / Math.PI));
}

/** Midheaven: the ecliptic degree at the highest point of the sky (longitude east positive). */
export function midheaven(date: Date, longitude: number): number {
  const time = A.MakeTime(date);
  const ramc = norm360(A.SiderealTime(time) * 15 + longitude) * (Math.PI / 180);
  const eps = A.e_tilt(time).tobl * (Math.PI / 180);
  return norm360(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * (180 / Math.PI));
}

/**
 * Next time after `from` when `body` enters a new sign (used for Venus Transit Drops).
 * Coarse 1-day scan, then bisection to ~1 minute.
 */
export function nextIngress(body: Body, from: Date, maxDays = 400): { date: Date; longitude: number } | null {
  const signOf = (d: Date) => Math.floor(eclipticLongitude(body, d) / 30);
  const start = signOf(from);
  let lo = from.getTime();
  const step = 86_400_000;
  for (let i = 1; i <= maxDays; i++) {
    const hi = from.getTime() + i * step;
    if (signOf(new Date(hi)) !== start) {
      let a = lo, b = hi;
      while (b - a > 60_000) {
        const m = (a + b) / 2;
        if (signOf(new Date(m)) === start) a = m; else b = m;
      }
      const date = new Date(b);
      return { date, longitude: eclipticLongitude(body, date) };
    }
    lo = hi;
  }
  return null;
}

/** Moon phase angle (0 = new, 90 = first quarter, 180 = full, 270 = last quarter) and lit fraction. */
export function moonPhase(date: Date): { angle: number; illumination: number } {
  const angle = A.MoonPhase(A.MakeTime(date));
  return { angle, illumination: (1 - Math.cos((angle * Math.PI) / 180)) / 2 };
}

/** True when the body moves backwards along the zodiac around this date (apparent retrograde). */
export function isRetrograde(body: Body, date: Date): boolean {
  if (body === "Sun" || body === "Moon") return false;
  const a = eclipticLongitude(body, new Date(date.getTime() - 12 * 3_600_000));
  const b = eclipticLongitude(body, new Date(date.getTime() + 12 * 3_600_000));
  const d = ((b - a + 540) % 360) - 180;
  return d < 0;
}

/**
 * Where a body stands over the Earth: the place that has it overhead (sub-point, degrees, east positive) and its
 * declination. From here one gets every horizon: at latitude φ it rises and sets where cos H = −tan φ · tan δ.
 */
export function subPoint(body: Body, date: Date): { lat: number; lon: number } {
  const time = A.MakeTime(date);
  const eqd = A.RotateVector(A.Rotation_EQJ_EQD(time), A.GeoVector(A.Body[body], time, true));
  const s = A.SphereFromVector(eqd);
  const lon = norm360(s.lon - A.SiderealTime(time) * 15);
  return { lat: s.lat, lon: lon > 180 ? lon - 360 : lon };
}
