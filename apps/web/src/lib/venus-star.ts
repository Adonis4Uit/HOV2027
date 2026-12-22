import { subPoint } from "@hov/astro";

/** A year of Venus against the Sun, every five days: height of the Sun and of Venus over the equator and how far behind the Sun she follows (degrees). */
export type VenusStarDay = [sunDec: number, venusDec: number, behind: number];
export const STEP = 5;
export function venusStarYear(from = new Date(), n = 74): VenusStarDay[] {
  const r = (x: number) => Math.round(x * 100) / 100;
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(from.getTime() + i * STEP * 864e5), s = subPoint("Sun", d), v = subPoint("Venus", d);
    return [r(s.lat), r(v.lat), r(((v.lon - s.lon + 540) % 360) - 180)] as VenusStarDay;
  });
}
const D = Math.PI / 180;
export const dayAt = (y: VenusStarDay[], day: number): VenusStarDay => {
  const i = Math.min(y.length - 2, Math.floor(day / STEP)), f = Math.min(1, day / STEP - i), a = y[i]!, b = y[i + 1]!;
  return [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * f) as VenusStarDay;
};
/** Hour angle (degrees, west positive) at which a body of that declination stands at a height over the horizon; null when it never does. */
const hourAngle = (lat: number, dec: number, alt: number) => {
  const c = (Math.sin(alt * D) - Math.sin(lat * D) * Math.sin(dec * D)) / (Math.cos(lat * D) * Math.cos(dec * D));
  return c < -1 || c > 1 ? null : Math.acos(c) / D;
};
export const altAz = (lat: number, dec: number, ha: number) => {
  const alt = Math.asin(Math.sin(lat * D) * Math.sin(dec * D) + Math.cos(lat * D) * Math.cos(dec * D) * Math.cos(ha * D)) / D;
  const az = Math.atan2(-Math.sin(ha * D) * Math.cos(dec * D), Math.sin(dec * D) * Math.cos(lat * D) - Math.cos(dec * D) * Math.cos(ha * D) * Math.sin(lat * D)) / D;
  return { alt, az: (az + 360) % 360 };
};
/** Venus at that latitude: evening or morning, how many minutes between her and the Sun at the horizon, and where she stands in the twilight. */
export function venusStar(lat: number, [ds, dv, behind]: VenusStarDay) {
  const hs = hourAngle(lat, ds, -0.83), hv = hourAngle(lat, dv, -0.57);
  if (hs === null || hv === null) return null;
  // A body that follows the Sun is `behind` degrees less advanced: it sets later and rises later.
  const evening = (hv + behind - hs) * 4, morning = (hv - behind - hs) * 4;
  const side: "evening" | "morning" = evening >= morning ? "evening" : "morning";
  const minutes = Math.round(Math.max(evening, morning));
  const tw = hourAngle(lat, ds, -5) ?? hs + 12;
  const sg = side === "evening" ? 1 : -1;
  const sun = altAz(lat, ds, sg * tw), v = altAz(lat, dv, sg * tw - behind);
  return { side, minutes, seen: minutes >= 35 && v.alt > 2, sun, v, path: Array.from({ length: 13 }, (_, i) => altAz(lat, dv, sg * (tw + i * 10) - behind)) };
}
