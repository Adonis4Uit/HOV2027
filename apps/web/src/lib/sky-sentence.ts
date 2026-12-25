// C16 (switch «skyOneLine»): one sentence for every day, the same for the site, the HOV APP and the Stories. The sky of the day (Warsaw, midnight to
// midnight) decides which one: a new or full Moon first, then Venus or Mercury that turn, then who changes sign, then the sign of the Moon.
import { eclipticLongitude, SIGNS, type Body, type Sign } from "@hov/astro";

const DAY = 86_400_000;
export type SkyWhy = "moon" | "new" | "full" | "sun" | "venus" | "mars" | "mercury" | "back" | "on" | "vback" | "von";
/** `text` and `why` are keys of the messages (SkyLineDay); `angle` = how far the Moon is from the Sun at noon, for her picture. */
export type SkySentence = { iso: string; text: string; why: SkyWhy; sign: Sign; angle: number };
/** The owner's own sentences, by day (Admin › Social). */
export type SkyOwn = Record<string, Partial<Record<"pl" | "en" | "it", string>>>;

export const warsawIso = (d: Date | number = Date.now()) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

const lons = new Map<string, number>(), memo = new Map<string, SkySentence>();
const lon = (b: Body, t: number) => { const k = b + t; let v = lons.get(k); if (v === undefined) lons.set(k, (v = eclipticLongitude(b, new Date(t)))); return v; };
const diff = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180, sign = (l: number) => SIGNS[Math.floor((((l % 360) + 360) % 360) / 30)]!;

export function skySentence(iso: string): SkySentence {
  const had = memo.get(iso); if (had) return had;
  const a = Date.parse(`${iso}T00:00:00Z`) - 3_600_000, b = a + DAY, n = Math.round(a / DAY), elong = (t: number) => (((lon("Moon", t) - lon("Sun", t)) % 360) + 360) % 360;
  const e0 = elong(a), e1 = elong(b), angle = (e0 + ((e1 - e0 + 360) % 360) / 2) % 360;
  const make = (why: SkyWhy, s: Sign, text: string): SkySentence => { const r = { iso, text, why, sign: s, angle }; memo.set(iso, r); return r; };
  // The hour of the exact Moon inside the day gives the sign she is in.
  for (const [why, at] of [["new", 360], ["full", 180]] as const) {
    const end = e1 < e0 ? e1 + 360 : e1;
    if (e0 < at && end >= at) { const s = sign(lon("Moon", a + ((at - e0) / (end - e0)) * DAY)); return make(why, s, `${why}.${s}`); }
  }
  const turns = (x: Body) => { const p = diff(lon(x, a - DAY), lon(x, a)), q = diff(lon(x, a), lon(x, b)); return p > 0 && q <= 0 ? "back" : p < 0 && q >= 0 ? "on" : null; };
  const v = turns("Venus"); if (v) return make(v === "back" ? "vback" : "von", sign(lon("Venus", b)), v === "back" ? "vback.0" : "von.0");
  const m = turns("Mercury"); if (m) return make(m, sign(lon("Mercury", b)), `${m}.0`);
  for (const [body, why] of [["Sun", "sun"], ["Venus", "venus"], ["Mars", "mars"], ["Mercury", "mercury"]] as const) {
    const s = sign(lon(body, b)); if (s !== sign(lon(body, a))) return make(why, s, `${why}.${s}`);
  }
  const s = sign(lon("Moon", a + DAY / 2));
  return make("moon", s, `moon.${s}.${((n % 5) + 5) % 5}`);
}

export type SkyLines = { own: SkyOwn };
export const SKY_LINES: SkyLines = { own: {} };
export function normalizeSkyLines(x: unknown): SkyLines {
  const own: SkyOwn = {}, src = x && typeof x === "object" ? ((x as { own?: unknown }).own as Record<string, unknown> | undefined) : undefined;
  if (src && typeof src === "object") for (const [k, v] of Object.entries(src)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== "object") continue;
    const o: SkyOwn[string] = {}; for (const l of ["pl", "en", "it"] as const) { const s = (v as Record<string, unknown>)[l]; if (typeof s === "string" && s.trim()) o[l] = s.trim().slice(0, 160); }
    if (Object.keys(o).length) own[k] = o;
  }
  return { own };
}
