// The sky above a place at an instant, drawn on a canvas (idea 24): real stars, constellation lines, Milky Way, planets and Moon. Browser only.
import { longitudeOf } from "@hov/astro/cycles";
import { type Body, moonPhase, subPoint } from "@hov/astro";

export const SKY_STYLES = {
  night: { bg: "#0B1026", in: "#141B3F", ink: "#F4EAD2", soft: "#A9A6B8", line: "#C9A46A", milk: "#8FA4E8", star: "#FFFFFF" },
  wine: { bg: "#3A0D1D", in: "#54152C", ink: "#FFF0D8", soft: "#DDB3A4", line: "#F0CB86", milk: "#F2A7A7", star: "#FFF6E6" },
  ivory: { bg: "#F6EFE0", in: "#FBF7EC", ink: "#2A1A20", soft: "#7F6D5D", line: "#A97F38", milk: "#B9A98C", star: "#2A1A20" },
  forest: { bg: "#10241C", in: "#18352A", ink: "#F2ECDA", soft: "#A5B5A2", line: "#CDAE6C", milk: "#9CCBB2", star: "#FFFFFF" },
} as const;
export type SkyStyle = keyof typeof SKY_STYLES;
export type SkyBody = { body: Body; up: boolean };
export type SkyFacts = { bodies: SkyBody[]; sunUp: boolean; moonAngle: number };
type Spot = { latitude: number; longitude: number };

const RAD = Math.PI / 180, PLANETS: Body[] = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
export const SKY_GLYPH: Record<Body, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };
const gmst = (d: Date) => { const j = d.getTime() / 86_400_000 + 2_440_587.5 - 2_451_545, T = j / 36_525; return (((280.46061837 + 360.98564736629 * j + 0.000387933 * T * T) % 360) + 360) % 360; };
/** Right ascension and declination of 2000 moved to the year of the map. */
const precess = (ra: number, de: number, years: number): [number, number] => { const m = 0.012812 * years, n = 0.0055674 * years, a = ra * RAD; return [ra + m + n * Math.sin(a) * Math.tan(Math.max(-88, Math.min(88, de)) * RAD), de + n * Math.cos(a)]; };
/** Hour angle and declination → sky seen from below: north up, east on the left; 1 = the horizon. */
function project(h: number, de: number, lat: number): { x: number; y: number; alt: number } {
  const H = h * RAD, d = de * RAD, f = lat * RAD, s = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(H), alt = Math.asin(Math.max(-1, Math.min(1, s)));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H)), r = Math.tan((Math.PI / 2 - alt) / 2);
  return { x: -r * Math.sin(az), y: -r * Math.cos(az), alt: alt / RAD };
}
const bodyAt = (b: Body, when: Date, at: Spot) => { const p = subPoint(b, when); return project(at.longitude - p.lon, p.lat, at.latitude); };
export const skyFacts = (when: Date, at: Spot): SkyFacts => ({ bodies: PLANETS.map((body) => ({ body, up: bodyAt(body, when, at).alt > 0 })).concat([{ body: "Moon", up: bodyAt("Moon", when, at).alt > 0 }]), sunUp: bodyAt("Sun", when, at).alt > -6, moonAngle: moonPhase(when).angle });
export const venusLon = (when: Date) => longitudeOf("Venus", when);

const bytes = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new DataView(u.buffer); };
let data: Promise<typeof import("./sky-data")> | null = null;
const load = () => (data ??= import("./sky-data"));

export type Poster = { when: Date; at: Spot; style: SkyStyle; title: string; small: string; lines: string[]; show: { lines: boolean; labels: boolean; milky: boolean }; names: Record<string, string>; dirs: [string, string, string, string]; font: string; house: string };
/** Width 1000 units; height 1414 (A series). The same picture on the screen, as PNG and for the PDF. */
export async function drawSky(canvas: HTMLCanvasElement, width: number, o: Poster) {
  const D = await load(); await document.fonts.ready;
  const W = width, H = Math.round(width * Math.SQRT2), u = W / 1000, x = canvas.getContext("2d")!, C = SKY_STYLES[o.style];
  canvas.width = W; canvas.height = H;
  const cx = W / 2, cy = 500 * u, R = 400 * u, sid = gmst(o.when) + o.at.longitude, years = (o.when.getTime() - Date.UTC(2000, 0, 1)) / 31_557_600_000, lat = o.at.latitude;
  const P = (ra: number, de: number) => { const [a, d] = precess(ra, de, years); return project(sid - a, d, lat); };
  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = C.line; x.lineWidth = 2.4 * u; x.strokeRect(34 * u, 34 * u, W - 68 * u, H - 68 * u); x.lineWidth = 0.8 * u; x.strokeRect(43 * u, 43 * u, W - 86 * u, H - 86 * u);
  // The dome.
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, C.in); g.addColorStop(1, o.style === "ivory" ? "#F1E7D1" : C.bg); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
  if (o.show.milky) {
    // North or south pole of the Galaxy, whichever is up: it must stay outside the band.
    let pole = P(192.86, 27.13); if (pole.alt < 0) pole = P(12.86, -27.13);
    D.MILKY.forEach((m) => {
      const v = bytes(m), path = new Path2D(); let i = 0;
      while (i < v.byteLength) { const n = v.getInt16(i, true); i += 2; for (let k = 0; k < n; k++, i += 4) { const p = P(v.getInt16(i, true) / 180, v.getInt16(i + 2, true) / 180), X = cx + Math.max(-60, Math.min(60, p.x)) * R, Y = cy + Math.max(-60, Math.min(60, p.y)) * R; if (k) path.lineTo(X, Y); else path.moveTo(X, Y); } path.closePath(); }
      if (x.isPointInPath(path, cx + pole.x * R, cy + pole.y * R, "evenodd")) path.rect(-90 * R, -90 * R, 180 * R + W, 180 * R + H);
      x.globalAlpha = o.style === "ivory" ? 0.13 : 0.075; x.fillStyle = C.milk; x.filter = `blur(${5 * u}px)`; x.fill(path, "evenodd"); x.filter = "none";
    });
    x.globalAlpha = 1;
  }
  if (o.show.lines) {
    const v = bytes(D.LINES); let i = 0; x.strokeStyle = C.line; x.lineWidth = 1 * u; x.globalAlpha = o.style === "ivory" ? 0.75 : 0.5; x.beginPath();
    while (i < v.byteLength) { const n = v.getInt16(i, true); i += 2; let last: { x: number; y: number; alt: number } | null = null; for (let k = 0; k < n; k++, i += 4) { const p = P(v.getInt16(i, true) / 180, v.getInt16(i + 2, true) / 180); if (last && (p.alt > -12 || last.alt > -12)) { x.moveTo(cx + last.x * R, cy + last.y * R); x.lineTo(cx + p.x * R, cy + p.y * R); } last = p; } }
    x.stroke(); x.globalAlpha = 1;
  }
  const v = bytes(D.STARS), many = v.byteLength / 6;
  for (let k = 0; k < many; k++) {
    const p = P(v.getInt16(k * 6, true) / 180, v.getInt16(k * 6 + 2, true) / 180); if (p.alt < 0) continue;
    const mag = v.getInt8(k * 6 + 4) / 20, bv = v.getInt8(k * 6 + 5) / 50, r = Math.max(0.55, 4.3 - mag * 0.78) * u, X = cx + p.x * R, Y = cy + p.y * R;
    if (o.style !== "ivory" && mag < 1.8) { const h = x.createRadialGradient(X, Y, 0, X, Y, r * 4.5); h.addColorStop(0, `${C.star}66`); h.addColorStop(1, `${C.star}00`); x.fillStyle = h; x.beginPath(); x.arc(X, Y, r * 4.5, 0, 7); x.fill(); }
    x.fillStyle = o.style === "ivory" ? C.star : bv < 0 ? "#DCE6FF" : bv > 1.2 ? "#FFE0B8" : C.star; x.globalAlpha = mag > 4 ? 0.65 : 1; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill();
  }
  x.globalAlpha = 1; x.textAlign = "center"; x.textBaseline = "middle";
  const space = (v2: string) => { (x as unknown as { letterSpacing: string }).letterSpacing = v2; };
  if (o.show.labels) {
    x.fillStyle = C.soft; space(`${2 * u}px`);
    for (const [name, ra, de, rank] of D.NAMES) { if (rank > 2) continue; const p = P(ra, de); if (p.alt < 9 || Math.hypot(p.x, p.y) > 0.9) continue; x.globalAlpha = rank === 1 ? 0.95 : 0.6; x.font = `400 ${(rank === 1 ? 11.5 : 9.5) * u}px ${o.font}`; x.fillText(name, cx + p.x * R, cy + p.y * R); }
    space("0px"); x.globalAlpha = 1;
  }
  for (const b of [...PLANETS, "Moon"] as Body[]) {
    const p = bodyAt(b, o.when, o.at); if (p.alt < 0) continue;
    const X = cx + p.x * R, Y = cy + p.y * R;
    if (b === "Moon") {
      const r = 15 * u, angle = moonPhase(o.when).angle, lit = Math.cos(angle * RAD), side = angle < 180 ? 1 : -1;
      x.fillStyle = o.style === "ivory" ? "#D8C9A8" : "#2a2733"; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill();
      x.fillStyle = o.style === "ivory" ? "#2A1A20" : "#FFF7E2"; x.beginPath(); x.arc(X, Y, r, -Math.PI / 2, Math.PI / 2, side < 0); x.ellipse(X, Y, Math.abs(lit) * r, r, 0, Math.PI / 2, -Math.PI / 2, side > 0 ? lit > 0 : lit < 0); x.fill();
      x.strokeStyle = C.line; x.lineWidth = 1 * u; x.beginPath(); x.arc(X, Y, r + 3 * u, 0, 7); x.stroke();
    } else { x.fillStyle = C.line; x.beginPath(); x.arc(X, Y, (b === "Venus" ? 6.4 : 4.6) * u, 0, 7); x.fill(); x.strokeStyle = C.line; x.lineWidth = 0.9 * u; x.beginPath(); x.arc(X, Y, (b === "Venus" ? 11 : 8) * u, 0, 7); x.stroke(); }
    if (o.show.labels || b === "Venus" || b === "Moon") { const out = p.y > 0.75 ? -1 : 1; x.fillStyle = C.ink; x.font = `400 ${15 * u}px ${o.font}`; x.fillText(o.names[b] ?? b, X, Y + out * (b === "Moon" ? 30 : 22) * u); }
  }
  x.restore(); x.textAlign = "center"; x.textBaseline = "middle";
  // The ring of the horizon, with the four directions.
  x.strokeStyle = C.line; x.lineWidth = 2.2 * u; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.lineWidth = 0.7 * u; x.beginPath(); x.arc(cx, cy, R + 9 * u, 0, 7); x.stroke();
  for (let k = 0; k < 72; k++) { const a = (k * 5 * Math.PI) / 180, l = k % 18 === 0 ? 0 : k % 6 === 0 ? 9 : 5; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * (R + l * u), cy + Math.sin(a) * (R + l * u)); x.stroke(); }
  x.font = `400 ${17 * u}px ${o.font}`; ([[0, -1], [-1, 0], [0, 1], [1, 0]] as const).forEach(([a, b], i) => { const k = R + 9 * u, X = cx + a * k, Y = cy + b * k; x.fillStyle = C.bg; x.beginPath(); x.arc(X, Y, 14 * u, 0, 7); x.fill(); x.fillStyle = C.line; x.fillText(o.dirs[i]!, X, Y + 1 * u); });
  // The words.
  x.textBaseline = "alphabetic";
  const fit = (s: string, y: number, size: number, col: string, max = 820) => { let z = size; do { x.font = `400 ${z * u}px ${o.font}`; z -= 1; } while (z > 9 && x.measureText(s).width > max * u); x.fillStyle = col; x.fillText(s, cx, y * u); return z; };
  const words = o.title.trim().split(/\s+/), rows: string[] = []; x.font = `400 ${62 * u}px ${o.font}`;
  for (const w of words) { const l = rows.at(-1); if (l && x.measureText(`${l} ${w}`).width < 800 * u) rows[rows.length - 1] = `${l} ${w}`; else rows.push(w); }
  const two = rows.slice(0, 2); if (rows.length > 2) two[1] = rows.slice(1).join(" ");
  let y = two.length > 1 ? 1030 : 1062; for (const r of two) { fit(r, y, 62, C.ink, 830); y += 66; }
  if (o.small.trim()) { fit(o.small.trim(), y + 6, 36, C.line); y += 48; }
  x.strokeStyle = C.line; x.lineWidth = 1 * u; x.beginPath(); x.moveTo(cx - 60 * u, (y - 12) * u); x.lineTo(cx + 60 * u, (y - 12) * u); x.stroke(); y += 28;
  for (const l of o.lines) { fit(l, y, 24, C.soft); y += 36; }
  space(`${6 * u}px`); fit(o.house, 1350, 15, C.line); space("0px");
}
