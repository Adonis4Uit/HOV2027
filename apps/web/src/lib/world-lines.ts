/**
 * G26: where on the Earth a planet of the birth stood on one of the four angles. `Spot` of the planet = the place that had it overhead.
 * mc: above the meridian; ic: under it; asc: rising; dsc: setting.
 */
export type Spot = { lat: number; lon: number };
export type Angle = "asc" | "mc" | "dsc" | "ic";
export const ANGLES: Angle[] = ["asc", "mc", "dsc", "ic"];
const D = Math.PI / 180, turn = (x: number) => ((x + 540) % 360 + 360) % 360 - 180, KM = 111.2;
/** One line as an SVG path in degrees (x = longitude, y = −latitude), cut where it leaves the map. */
export function lineOfAngle(s: Spot, a: Angle): string {
  if (a === "mc" || a === "ic") { const x = turn(s.lon + (a === "ic" ? 180 : 0)).toFixed(1); return `M${x} 70V-80`; }
  let out = "", last = NaN;
  for (let lat = -66; lat <= 72; lat += 1.5) {
    const c = -Math.tan(lat * D) * Math.tan(s.lat * D); if (Math.abs(c) > 1) { last = NaN; continue; }
    const h = Math.acos(c) / D, x = turn(s.lon + (a === "asc" ? -h : h));
    out += `${Number.isNaN(last) || Math.abs(x - last) > 90 ? "M" : "L"}${x.toFixed(1)} ${(-lat).toFixed(1)}`; last = x;
  }
  return out || "M-200 0";
}
/** The closest of the four lines to a place, and how far it is. */
export function nearestAngle(s: Spot, p: Spot): { angle: Angle; km: number } {
  const h = turn(p.lon - s.lon), alt = Math.asin(Math.sin(p.lat * D) * Math.sin(s.lat * D) + Math.cos(p.lat * D) * Math.cos(s.lat * D) * Math.cos(h * D)) / D, side = Math.abs(Math.asin(Math.cos(p.lat * D) * Math.sin(h * D)) / D);
  const hor = { angle: (h < 0 ? "asc" : "dsc") as Angle, km: Math.abs(alt) * KM }, mer = { angle: (Math.abs(h) < 90 ? "mc" : "ic") as Angle, km: side * KM };
  return hor.km < mer.km ? hor : mer;
}
