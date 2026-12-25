/**
 * The photo check of the house (idea B45, switch «photoCheck»): dark, washed out, blurred, small, or the same photo twice.
 * Pure sums on the pixels of a small copy; the reading of the file is in components/admin/PhotoCheck.
 */
export type Fault = "dark" | "bright" | "blur" | "small" | "double";
export type Facts = { w: number; h: number; /** Middle light, 0–255. */ light: number; /** The light of the brightest zones (19 points out of 20 are darker): low = really a dark photo, high = only a dark background. */ high: number; /** Share of nearly black and nearly white points. */ black: number; white: number; /** How sharp the sharpest zone is (blur lowers it everywhere). */ sharp: number; /** 64 signs of the picture: equal photos have equal signs. */ sign: string };

/** The long side of the copy that is measured: the same for every photo, or the numbers could not be compared. */
export const CHECK_SIDE = 640;
/** Below this the photo looks soft on a phone screen (three points for every point of the page). */
export const SMALL_SIDE = 900;

export function measure(px: Uint8ClampedArray | Uint8Array, w: number, h: number, real: { w: number; h: number }, step = 4): Facts {
  const g = new Float32Array(w * h);
  let sum = 0, black = 0, white = 0;
  const tones = new Uint32Array(256);
  for (let i = 0, j = 0; j < g.length; i += step, j++) { const v = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!; g[j] = v; sum += v; tones[Math.min(255, Math.round(v))]!++; if (v < 22) black++; if (v > 250) white++; }
  let high = 255;
  for (let left = g.length * 0.05; high > 0 && (left -= tones[high]!) > 0; high--);
  // Zones of a photo that are plain (a wall, the floor) are never sharp: the sharpest tenth of the zones tells about the focus.
  const n = 12, zones: number[] = [], zw = Math.floor(w / n), zh = Math.floor(h / n);
  for (let zy = 0; zy < n; zy++) for (let zx = 0; zx < n; zx++) {
    let a = 0, b = 0, c = 0;
    for (let y = Math.max(1, zy * zh); y < Math.min(h - 1, (zy + 1) * zh); y++) for (let x = Math.max(1, zx * zw); x < Math.min(w - 1, (zx + 1) * zw); x++) {
      const k = y * w + x, d = 4 * g[k]! - g[k - 1]! - g[k + 1]! - g[k - w]! - g[k + w]!;
      a += d; b += d * d; c++;
    }
    if (c) zones.push(b / c - (a / c) ** 2);
  }
  zones.sort((x, y) => y - x);
  const top = zones.slice(0, Math.max(1, Math.round(zones.length / 10)));
  // The signs: 9×8 points of light, each one brighter or darker than the next.
  let sign = "";
  const at = (cx: number, cy: number) => { let s = 0, c = 0; for (let y = Math.floor((cy * h) / 8); y < Math.floor(((cy + 1) * h) / 8); y += 2) for (let x = Math.floor((cx * w) / 9); x < Math.floor(((cx + 1) * w) / 9); x += 2) { s += g[y * w + x]!; c++; } return c ? s / c : 0; };
  for (let y = 0; y < 8; y++) { let was = at(0, y); for (let x = 1; x < 9; x++) { const now = at(x, y); sign += now > was ? "1" : "0"; was = now; } }
  return { w: real.w, h: real.h, light: sum / g.length, high, black: black / g.length, white: white / g.length, sharp: top.reduce((s, v) => s + v, 0) / top.length, sign };
}

export const apart = (a: string, b: string) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

/** What is wrong with a photo; `others` = the signs of the photos that come before it in the same piece. */
export function faultsOf(f: Facts, others: string[] = []): Fault[] {
  const out: Fault[] = [];
  if (f.high < 118 || (f.light < 62 && f.high < 150)) out.push("dark");
  if (f.light > 236 || (f.light > 215 && f.white > 0.6)) out.push("bright");
  if (f.sharp < 55) out.push("blur");
  if (Math.max(f.w, f.h) < SMALL_SIDE) out.push("small");
  if (others.some((s) => apart(s, f.sign) <= 4)) out.push("double");
  return out;
}

/** The remedy that can be done here and now: how much light to add (never so much that the whites burn). */
export const liftOf = (f: Facts) => Math.max(1.1, Math.min(2.4, 205 / Math.max(60, f.high)));

/** The head of Admin › Pieces › Photo check (read on the server; the rest of the texts are in the component). */
export const PHOTO_PAGE = {
  pl: { title: "Kontrola zdjęć", lead: "Każde zdjęcie rzeczy ze sklepu i ze szkiców: ciemne, nieostre, małe albo powtórzone. Przy każdym jest rada.", all: "Wszystkie rzeczy" },
  en: { title: "Photo check", lead: "Every photo of the pieces in the shop and in the drafts: dark, not sharp, small or repeated. Each one comes with its remedy.", all: "All pieces" },
  it: { title: "Controllo foto", lead: "Ogni foto dei capi in negozio e nelle bozze: scure, sfocate, piccole o ripetute. Accanto a ciascuna c'è il rimedio.", all: "Tutti i capi" },
};
