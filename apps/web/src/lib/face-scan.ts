/**
 * The self scanner v2 (HOV APP): reads a face by itself from a selfie or the front camera, in the browser.
 * MediaPipe Face Landmarker (478 points, iris included) finds the face; when it cannot load, a skin-tone map
 * finds the face box instead. From the points it reads skin, eyes, brows, hair and lips, balances the white from
 * the whites of the eyes, measures the face and gives the colour season (12 nuances) and the face shape.
 * Nothing leaves the phone.
 */
import { hex, lab, type Season, type SelfReading } from "./season";

export type RGB = [number, number, number];
export type Pt = { x: number; y: number };
export const MP_VERSION = "1.4.0";
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MP_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Vision = any;
type Landmarker = any;
let visionP: Promise<Vision> | null = null;
/** The MediaPipe vision bundle, loaded once from the CDN as an ES module. */
function loadVision(): Promise<Vision> {
  const w = window as any;
  if (w.__hovVision) return Promise.resolve(w.__hovVision);
  visionP ??= new Promise((res, rej) => {
    const to = window.setTimeout(() => { visionP = null; rej(new Error("vision-timeout")); }, 25_000);
    window.addEventListener("hov-vision", () => { window.clearTimeout(to); res(w.__hovVision); }, { once: true });
    const s = document.createElement("script");
    s.type = "module";
    s.textContent = `import * as v from "${MP_BASE}/vision_bundle.mjs"; window.__hovVision = v; window.dispatchEvent(new Event("hov-vision"));`;
    document.head.appendChild(s);
  });
  return visionP;
}
let lmP: Promise<Landmarker> | null = null;
/** One Face Landmarker for the page (GPU first, CPU if the phone refuses). */
export function getLandmarker(): Promise<Landmarker> {
  lmP ??= (async () => {
    const v = await loadVision();
    const files = await v.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
    const opts = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: MP_MODEL, delegate }, runningMode: "IMAGE", numFaces: 1, outputFaceBlendshapes: false, outputFacialTransformationMatrixes: false });
    try {
      return await v.FaceLandmarker.createFromOptions(files, opts("GPU"));
    } catch {
      return await v.FaceLandmarker.createFromOptions(files, opts("CPU"));
    }
  })().catch((e) => { lmP = null; throw e; });
  return lmP;
}
/** Mesh edges (pairs of landmark indices) for the scan animation. */
export function meshEdges(): [number, number][] {
  const v = (window as any).__hovVision;
  const list = v?.FaceLandmarker?.FACE_LANDMARKS_TESSELATION as { start: number; end: number }[] | undefined;
  return list ? list.map((e) => [e.start, e.end]) : [];
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Face contour (indices in order around the face). */
export const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const CHEEKS = [50, 280, 101, 330, 123, 352, 117, 346];
const FOREHEAD = [151, 9, 108, 337];
const BROW_MID: [number, number][] = [[63, 53], [105, 52], [66, 65], [107, 55], [293, 283], [334, 282], [296, 295], [336, 285]];
const LIP_BODY: [number, number][] = [[0, 13], [37, 82], [267, 312], [17, 14], [84, 87], [314, 317]];

// ——— pixels ———
function patch(g: CanvasRenderingContext2D, W: number, H: number, p: Pt, r: number): RGB[] {
  const x = Math.round(p.x * W), y = Math.round(p.y * H);
  const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), w = Math.min(W - x0, r * 2 + 1), h = Math.min(H - y0, r * 2 + 1);
  if (w <= 0 || h <= 0) return [];
  const d = g.getImageData(x0, y0, w, h).data;
  const out: RGB[] = [];
  for (let i = 0; i < d.length; i += 4) out.push([d[i]!, d[i + 1]!, d[i + 2]!]);
  return out;
}
const lum = (c: RGB) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
/** Median colour of the pixels between two quantiles of brightness (drops shadows and shine). */
function robust(px: RGB[], lo = 0.2, hi = 0.8): RGB | null {
  if (px.length < 3) return null;
  const s = [...px].sort((a, b) => lum(a) - lum(b)).slice(Math.floor(px.length * lo), Math.max(Math.floor(px.length * lo) + 1, Math.floor(px.length * hi)));
  return [0, 1, 2].map((k) => { const v = s.map((p) => p[k]!).sort((m, n) => m - n); return v[v.length >> 1]!; }) as RGB;
}
const mix = (cs: (RGB | null)[]): RGB | null => {
  const ok = cs.filter((c): c is RGB => !!c);
  if (!ok.length) return null;
  return [0, 1, 2].map((k) => { const v = ok.map((c) => c[k]!).sort((m, n) => m - n); return v[v.length >> 1]!; }) as RGB;
};
const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export type ScanSample = { key: "skin" | "eyes" | "brows" | "hair" | "lips" | "white"; p: Pt; rgb: RGB };
export type FaceShape = "oval" | "round" | "square" | "oblong" | "heart" | "diamond";
export type Nuance = "light" | "true" | "bright" | "soft" | "deep";
export type FaceScan = {
  v: 2;
  mode: "mesh" | "box";
  points: number;
  reading: SelfReading;
  nuance: Nuance;
  lips: string;
  brows: string;
  /** 0–100 for the gauges: warmth (cool→warm), value (deep→light), chroma (soft→bright), contrast. */
  gauges: { warmth: number; value: number; chroma: number; contrast: number };
  white: "balanced" | "corrected" | "none";
  cast: "warm" | "cool" | "neutral";
  shape: FaceShape;
  ratios: { length: number; jaw: number; forehead: number };
  symmetry: number;
  names: { skin: string; hair: string; eyes: string };
  oval: Pt[];
  at: string;
  /** Set when an AI that sees images checked the colours (Admin › HOV APP › AI vision). */
  ai?: { model: string; conf: number; notes: string; issues: string[] };
};

const hueOf = (c: RGB) => { const [, a, b] = lab(c); return (Math.atan2(b, a) * 180) / Math.PI; };
const chromaOf = (c: RGB) => { const [, a, b] = lab(c); return Math.hypot(a, b); };
const dE = (c: RGB, d: RGB) => { const x = lab(c), y = lab(d); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Names of colours (keys translated in HovApp.scan2.names). */
function skinName(c: RGB): string {
  const [L] = lab(c);
  const h = hueOf(c);
  if (L > 72) return h > 58 ? "ivory" : "porcelain";
  if (L > 63) return h > 60 ? "honey" : "beige";
  if (L > 53) return h > 66 ? "olive" : "golden";
  if (L > 42) return "amber";
  return L > 30 ? "cocoa" : "ebony";
}
function hairName(c: RGB): string {
  const [L, a, b] = lab(c);
  const ch = Math.hypot(a, b);
  if (L < 20) return "black";
  if (ch < 9 && L > 52) return "grey";
  if (a > 13 && ch > 30 && a > b * 0.35) return "red";
  if (L < 30) return "darkBrown";
  if (L < 40) return "brown";
  if (L < 52) return "lightBrown";
  return L < 62 ? "darkBlonde" : "blonde";
}
function eyeName(c: RGB): string {
  const [L, a, b] = lab(c);
  const ch = Math.hypot(a, b);
  const h = (Math.atan2(b, a) * 180) / Math.PI;
  if (L < 24 && ch < 12) return "black";
  if (b < -3 || (h < -70 && h > -160 && ch > 4)) return L > 48 ? "lightBlue" : "blue";
  if (ch < 8) return L < 38 ? "brown" : "grey";
  if (a < 1 && b > 3) return "green";
  if (b > 18 && L > 40) return "amber";
  if (L > 36 && b > 8) return "hazel";
  return "brown";
}

/** Fine nuance of the season (12-season system), from the strongest trait. */
function nuanceOf(season: Season, value: number, chroma: number, contrast: number): Nuance {
  if (season === "spring") return value > 64 ? "light" : chroma > 60 || contrast > 62 ? "bright" : "true";
  if (season === "summer") return value > 64 ? "light" : chroma < 40 ? "soft" : "true";
  if (season === "autumn") return value < 38 ? "deep" : chroma < 40 ? "soft" : "true";
  return value < 36 ? "deep" : chroma > 58 && contrast > 58 ? "bright" : "true";
}

/** Face shape from MediaPipe proportions (calibrated on the face map, not on a ruler). */
function shapeOf(lr: number, jr: number, fr: number): FaceShape {
  if (lr > 1.4) return "oblong";
  if (fr - jr > 0.17 && jr < 0.76) return "heart";
  if (fr < 0.84 && jr < 0.79) return "diamond";
  if (lr < 1.3 && jr >= 0.85) return "square";
  if (lr < 1.23) return "round";
  return "oval";
}

export type Box = { x: number; y: number; w: number; h: number };
/** Without the model: the patch of skin tones (YCbCr) in the middle is taken as the face; null when unsure. */
export function skinBox(c: HTMLCanvasElement): Box | null {
  const sw = 96, sh = Math.round((c.height / c.width) * 96);
  const t = document.createElement("canvas");
  t.width = sw;
  t.height = sh;
  const g = t.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(c, 0, 0, sw, sh);
  const d = g.getImageData(0, 0, sw, sh).data;
  const cols = new Array(sw).fill(0), rows = new Array(sh).fill(0);
  for (let y = 0; y < sh; y++) for (let x = Math.floor(sw * 0.12); x < sw * 0.88; x++) {
    const i = (y * sw + x) * 4, r = d[i]!, gg = d[i + 1]!, b = d[i + 2]!;
    const Y = 0.299 * r + 0.587 * gg + 0.114 * b, cb = 128 - 0.168736 * r - 0.331264 * gg + 0.5 * b, cr = 128 + 0.5 * r - 0.418688 * gg - 0.081312 * b;
    if (Y > 45 && cr > 138 && cr < 175 && cb > 82 && cb < 125 && r > gg && r > b) { cols[x]++; rows[y]++; }
  }
  const span = (h: number[], min: number) => {
    let a = -1, b = -1;
    h.forEach((v, i) => { if (v >= min) { if (a < 0) a = i; b = i; } });
    return a < 0 ? null : [a, b] as const;
  };
  const cx = span(cols, sh * 0.18), cy = span(rows, sw * 0.14);
  if (!cx || !cy) return null;
  const w = (cx[1] - cx[0]) / sw, h = Math.min((cy[1] - cy[0]) / sh, w * 1.5);
  // A wall or a sofa in skin tones would cover the picture: then the oval guide is safer.
  if (w < 0.2 || h < 0.2 || w > 0.7 || h > 0.85) return null;
  return { x: cx[0] / sw, y: cy[0] / sh, w, h };
}

/** Pixels of a ring (the iris without pupil and lid shadow), lower part weighted. */
function ring(g: CanvasRenderingContext2D, W: number, H: number, c: Pt, rad: number): RGB[] {
  const cx = c.x * W, cy = c.y * H, r = Math.max(2, rad);
  const x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r)), w = Math.min(W - x0, Math.ceil(r * 2) + 1), h = Math.min(H - y0, Math.ceil(r * 2) + 1);
  if (w <= 0 || h <= 0) return [];
  const d = g.getImageData(x0, y0, w, h).data;
  const out: RGB[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x0 + x - cx, dy = y0 + y - cy, q = Math.hypot(dx, dy) / r;
    if (q < 0.38 || q > 0.88 || dy < -0.35 * r) continue;
    const i = (y * w + x) * 4;
    out.push([d[i]!, d[i + 1]!, d[i + 2]!]);
  }
  return out;
}

type Traits = { warmth: number; value: number; chroma: number; contrast: number; W: number };
/** The season from skin, hair and eyes: undertone from the skin hue (with hair and eyes helping), depth, clarity, contrast. */
export function classify(skin: RGB, hair: RGB, eyes: RGB): { reading: SelfReading; traits: Traits } {
  const [Ls] = lab(skin), [Lh] = lab(hair), [Le] = lab(eyes);
  const hs = hueOf(skin), Cs = chromaOf(skin), Ch = chromaOf(hair), Ce = chromaOf(eyes), hh = hueOf(hair);
  const wSkin = clamp((hs - 52) / 8, -2.2, 2.2) * clamp((Cs - 4) / 8, 0.25, 1);
  const wHair = Ch > 16 ? clamp((hh - 48) / 22, -1, 1) * clamp((Ch - 12) / 18, 0, 1) + (hairName(hair) === "red" ? 0.8 : 0) : Lh > 50 ? -0.5 : Lh < 22 ? -0.4 : -0.15;
  const en = eyeName(eyes);
  const wEye = en === "green" || en === "hazel" || en === "amber" ? 0.45 : en === "blue" || en === "lightBlue" || en === "grey" ? -0.45 : 0;
  const W = wSkin + wHair * 0.8 + wEye * 0.6;
  const value = Math.round(clamp(((Ls * 0.5 + Lh * 0.3 + Le * 0.2) - 30) / 40 * 100, 0, 100));
  const gap = Math.max(Math.abs(Ls - Lh), Math.abs(Ls - Le) * 0.85);
  const contrast = Math.round(clamp(((gap - 6) / 48) * 100, 0, 100));
  const chroma = Math.round(clamp(((Ce * 0.4 + gap * 0.8 + Ch * 0.25) - 12) / 45 * 100, 0, 100));
  const warmth = Math.round(clamp(50 + W * 16, 0, 100));
  const undertone = W > 0.6 ? "warm" : W < -0.6 ? "cool" : "neutral";
  const deep = value < 40, light = value > 62, bright = chroma > 58, soft = chroma < 38;
  let season: Season;
  if (undertone === "warm") season = deep || (soft && !light) ? "autumn" : light || bright ? "spring" : chroma >= 48 ? "spring" : "autumn";
  else if (undertone === "cool") season = deep || (bright && contrast > 55) ? "winter" : "summer";
  else season = deep ? (W > 0 ? "autumn" : "winter") : bright && contrast > 70 ? "winter" : light ? (W > 0 ? "spring" : "summer") : bright ? (W > 0 ? "spring" : "winter") : soft ? (W > 0 ? "autumn" : "summer") : W >= 0 ? "autumn" : "summer";
  const contrastWord = contrast > 62 ? "high" : contrast > 32 ? "medium" : "low";
  return { reading: { season, undertone, contrast: contrastWord, skin: hex(skin), hair: hex(hair), eyes: hex(eyes) }, traits: { warmth, value, chroma, contrast, W } };
}

/** Read the face. `lm` = normalised landmarks (MediaPipe) or null; `box` used when there are none. */
export function analyse(c: HTMLCanvasElement, lm: Pt[] | null, box: Box | null): FaceScan | null {
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  const W = c.width, H = c.height;
  const take = (p: Pt, r: number, lo = 0.2, hi = 0.8) => robust(patch(g, W, H, p, r), lo, hi);
  const R = Math.max(3, Math.round(W / 90));
  let skin: RGB | null, eyes: RGB | null, brows: RGB | null, hair: RGB | null, lips: RGB | null, white: RGB | null = null;
  let oval: Pt[] = [];
  let ratios = { length: 1.3, jaw: 0.8, forehead: 0.9 };
  let shape: FaceShape = "oval";
  let symmetry = 0;
  if (lm && lm.length >= 468) {
    const P = (i: number) => lm[i]!;
    skin = mix([...CHEEKS, ...FOREHEAD].map((i) => take(P(i), R, 0.3, 0.8)));
    // Iris: a ring between pupil and edge, lower part (no lid shadow), without the shine.
    const iris = (ctr: number, edge: number) => {
      const c0 = P(ctr), e = P(edge);
      const rad = Math.hypot((e.x - c0.x) * W, (e.y - c0.y) * H);
      return robust(ring(g, W, H, c0, rad), 0.3, 0.88);
    };
    eyes = lm.length > 476 ? mix([iris(468, 469), iris(473, 474), iris(468, 471), iris(473, 476)]) : mix([take(P(159), R, 0.1, 0.4), take(P(386), R, 0.1, 0.4)]);
    // Whites of the eyes: between the iris and the corners; the brightest pixels.
    if (lm.length > 476) white = mix([take(lerp(P(468), P(33), 0.6), Math.max(2, R - 1), 0.6, 0.97), take(lerp(P(473), P(263), 0.6), Math.max(2, R - 1), 0.6, 0.97), take(lerp(P(468), P(133), 0.62), Math.max(2, R - 1), 0.6, 0.97), take(lerp(P(473), P(362), 0.62), Math.max(2, R - 1), 0.6, 0.97)]);
    // Brows: the middle of each brow (between its upper and lower line), darkest hairs only.
    brows = mix(BROW_MID.map(([u, l]) => take(lerp(P(u), P(l), 0.5), Math.max(2, R - 2), 0.03, 0.3)));
    // Lips: the body of the lips, not the line between them (teeth when smiling).
    lips = mix(LIP_BODY.map(([a, b]) => take(lerp(P(a), P(b), 0.5), Math.max(2, R - 3), 0.2, 0.7)));
    // Hair: walk away from the face in small steps (up from the forehead, out from the temples and the cheeks):
    // skin, a blurry edge, then the hair. The hair is the first run of at least two similar patches that are not skin.
    const top = P(10), chin = P(152), fh = chin.y - top.y, fw = Math.abs(P(454).x - P(234).x);
    const walk = (from: Pt, dx: number, dy: number, steps: number): RGB | null => {
      let seg: RGB[] = [];
      for (let i = 1; i <= steps; i++) {
        const p = { x: from.x + dx * i, y: from.y + dy * i };
        if (p.y < 0.01 || p.y > 0.99 || p.x < 0.01 || p.x > 0.99) break;
        const col = take(p, Math.max(2, R - 1), 0.25, 0.85);
        if (!col || !skin) continue;
        if (!seg.length) { if (dE(col, skin) > 12) seg.push(col); continue; }
        if (dE(col, mix(seg)!) > 18) { if (seg.length >= 2) break; seg = dE(col, skin) > 12 ? [col] : []; continue; }
        seg.push(col);
      }
      return seg.length >= 2 ? mix(seg) : null;
    };
    const up = -fh * 0.025, out = fw * 0.035;
    const runs = [
      walk(top, 0, up, 18), walk(P(109), 0, up, 18), walk(P(338), 0, up, 18),
      walk(P(127), -out, 0, 8), walk(P(356), out, 0, 8), walk(P(234), -out, 0, 7), walk(P(454), out, 0, 7),
    ].filter((c): c is RGB => !!c);
    // Drop what looks like a wall (very light and grey) or, with coloured brows, grey patches; then keep the lit part
    // of the hair (the brighter 60%), which is the colour people see.
    const bc = brows ? chromaOf(brows) : 0;
    // (and, with dark brows, anything lighter than the skin: hair lighter than the face is rare, a wall is not).
    const sl = skin ? lab(skin)[0] : 100, bl = brows ? lab(brows)[0] : 100;
    const ok = runs.filter((r) => !(lab(r)[0] > 78 && chromaOf(r) < 12) && !(bc > 10 && chromaOf(r) < 6) && !(bl < 38 && lab(r)[0] > Math.max(bl + 25, sl - 8)));
    const pool = ok.length ? ok : bl < 38 ? [] : runs;
    const hp = pool.length >= 2 ? robust(pool, 0.4, 1) : pool[0] ?? null;
    hair = hp ?? brows;
    oval = FACE_OVAL.map((i) => P(i));
    const d = (a: number, b: number) => Math.hypot((P(a).x - P(b).x) * W, (P(a).y - P(b).y) * H);
    const len = d(10, 152), cheek = d(234, 454), jaw = d(172, 397), forehead = d(54, 284);
    ratios = { length: len / cheek, jaw: jaw / cheek, forehead: forehead / cheek };
    shape = shapeOf(ratios.length, ratios.jaw, ratios.forehead);
    // Symmetry: mirrored pairs at the same distance from the middle line (nose bridge 168 – chin 152).
    const a = P(168), b = P(152);
    const side = (p: Pt) => Math.abs(((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / Math.hypot(b.x - a.x, b.y - a.y));
    const pairs: [number, number][] = [[33, 263], [61, 291], [234, 454], [172, 397], [105, 334], [50, 280], [58, 288]];
    const err = pairs.map(([l, r]) => { const x = side(P(l)), y = side(P(r)); return Math.abs(x - y) / Math.max(x, y, 1e-6); });
    symmetry = Math.round(Math.max(70, 100 - (err.reduce((s, v) => s + v, 0) / err.length) * 160));
  } else {
    // Quick method: the face inside the oval guide (or the skin patch), points like the classic scanner.
    const bx = box ?? { x: 0.21, y: 0.09, w: 0.58, h: 0.68 };
    const at = (fx: number, fy: number): Pt => ({ x: bx.x + bx.w * fx, y: bx.y + bx.h * fy });
    skin = mix([take(at(0.28, 0.62), R, 0.3, 0.8), take(at(0.72, 0.62), R, 0.3, 0.8), take(at(0.5, 0.22), R, 0.3, 0.8)]);
    eyes = mix([take(at(0.33, 0.46), R, 0.05, 0.35), take(at(0.67, 0.46), R, 0.05, 0.35)]);
    brows = mix([take(at(0.33, 0.37), R, 0.05, 0.4), take(at(0.67, 0.37), R, 0.05, 0.4)]);
    lips = take(at(0.5, 0.8), R);
    const hp = take({ x: bx.x + bx.w * 0.5, y: Math.max(0.02, bx.y + bx.h * 0.01) }, R, 0.15, 0.7);
    hair = hp && brows ? (Math.abs(lab(hp)[0] - lab(brows)[0]) > 30 ? brows : mix([hp, brows])) : hp ?? brows;
    oval = Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2 - Math.PI / 2; return { x: bx.x + bx.w / 2 + (Math.cos(t) * bx.w) / 2, y: bx.y + bx.h / 2 + (Math.sin(t) * bx.h) / 2 }; });
    const lr = (bx.h * H) / (bx.w * W);
    ratios = { length: lr, jaw: 0.8, forehead: 0.9 };
    shape = lr > 1.5 ? "oblong" : lr < 1.18 ? "round" : "oval";
  }
  if (!skin || !eyes || !hair) return null;
  // White balance and exposure from the whites of the eyes (they should be neutral and bright), gently.
  let wb = "none" as FaceScan["white"];
  if (white && lum(white) > 95) {
    const m = (white[0] + white[1] + white[2]) / 3;
    const k = white.map((v) => clamp(m / Math.max(1, v), 0.85, 1.18)) as [number, number, number];
    const gain = clamp(185 / Math.max(1, lum(white)), 0.92, 1.15);
    const off = Math.max(...k) - Math.min(...k);
    wb = off > 0.035 || Math.abs(gain - 1) > 0.06 ? "corrected" : "balanced";
    const fix = (c: RGB | null): RGB | null => (c ? (c.map((v, i) => clamp(v * k[i]! * gain, 0, 255)) as RGB) : null);
    skin = fix(skin)!; eyes = fix(eyes)!; hair = fix(hair)!; brows = fix(brows); lips = fix(lips);
  }
  const { reading, traits } = classify(skin, hair, eyes);
  // Light cast of the whole picture (a warm bulb makes everyone look "autumn").
  const all = robust(patch(g, W, H, { x: 0.5, y: 0.5 }, Math.round(Math.min(W, H) / 2) - 1), 0.1, 0.9);
  const castB = all ? lab(all)[2] : 0;
  const cast = castB > 18 ? "warm" : castB < -6 ? "cool" : "neutral";
  return {
    v: 2,
    mode: lm ? "mesh" : "box",
    points: lm ? lm.length : 0,
    reading,
    nuance: nuanceOf(reading.season, traits.value, traits.chroma, traits.contrast),
    lips: lips ? hex(lips) : reading.skin,
    brows: brows ? hex(brows) : reading.hair,
    gauges: { warmth: traits.warmth, value: traits.value, chroma: traits.chroma, contrast: traits.contrast },
    white: wb,
    cast,
    shape,
    ratios: { length: Math.round(ratios.length * 100) / 100, jaw: Math.round(ratios.jaw * 100) / 100, forehead: Math.round(ratios.forehead * 100) / 100 },
    symmetry,
    names: { skin: skinName(skin), hair: hairName(hair), eyes: eyeName(eyes) },
    oval,
    at: new Date().toISOString(),
  };
}

/** Points to show during the scan animation (sampled again, cheap, for positions only). */
export function samplePoints(lm: Pt[] | null, box: Box | null): { key: ScanSample["key"]; p: Pt }[] {
  if (lm && lm.length >= 468) {
    const P = (i: number) => lm[i]!;
    const top = P(10), chin = P(152), up = (chin.y - top.y) * 0.18;
    return [
      { key: "skin", p: P(50) }, { key: "skin", p: P(280) }, { key: "skin", p: P(151) },
      ...(lm.length > 476 ? [{ key: "white" as const, p: lerp(P(468), P(33), 0.62) }, { key: "eyes" as const, p: P(468) }, { key: "eyes" as const, p: P(473) }] : []),
      { key: "brows", p: P(105) }, { key: "brows", p: P(334) },
      { key: "hair", p: { x: top.x, y: Math.max(0.02, top.y - up) } },
      { key: "lips", p: P(14) },
    ];
  }
  const bx = box ?? { x: 0.21, y: 0.09, w: 0.58, h: 0.68 };
  const at = (fx: number, fy: number): Pt => ({ x: bx.x + bx.w * fx, y: bx.y + bx.h * fy });
  return [{ key: "skin", p: at(0.28, 0.62) }, { key: "skin", p: at(0.72, 0.62) }, { key: "eyes", p: at(0.33, 0.46) }, { key: "eyes", p: at(0.67, 0.46) }, { key: "brows", p: at(0.33, 0.37) }, { key: "hair", p: { x: bx.x + bx.w / 2, y: Math.max(0.02, bx.y + bx.h * 0.01) } }, { key: "lips", p: at(0.5, 0.8) }];
}

/** Read a face from any image (a file, a video frame): 720 × 960 cover crop, face map, colours. Null if no face. */
export async function scanImage(src: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; videoHeight?: number }, mirror = false): Promise<FaceScan | null> {
  const c = document.createElement("canvas");
  c.width = 720;
  c.height = 960;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  const sw = src.videoWidth || (src.width as number), sh = src.videoHeight || (src.height as number);
  const k = Math.max(720 / sw, 960 / sh);
  const cw = 720 / k, ch = 960 / k;
  if (mirror) { g.translate(720, 0); g.scale(-1, 1); }
  g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, 720, 960);
  g.setTransform(1, 0, 0, 1, 0, 0);
  let lm: Pt[] | null = null;
  try {
    const l = await getLandmarker();
    lm = (l.detect(c)?.faceLandmarks?.[0] as Pt[] | undefined) ?? null;
  } catch { /* model unavailable: quick reading */ }
  return analyse(c, lm, lm ? null : skinBox(c));
}

/** A picture from a file input, decoded. */
export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ko(new Error("image"));
    img.src = url;
  });
}

/**
 * The phone's reading corrected by the AI's look at the same photo: colours, season, nuance and face shape
 * come from the AI (it corrects the light as a colour analyst would); gauges are measured again on its colours.
 */
export function withAi(scan: FaceScan, ai: { skin_hex?: string | null; hair_hex?: string | null; eyes_hex?: string | null; season?: Season; undertone?: SelfReading["undertone"]; contrast?: SelfReading["contrast"]; nuance?: Nuance; face_shape?: FaceShape; confidence?: number; notes?: string; issues?: string[] }, model: string): FaceScan {
  const ok = (h?: string | null) => !!h && /^#[0-9a-fA-F]{6}$/.test(h);
  const skin = ok(ai.skin_hex) ? hexRgb(ai.skin_hex!) : hexRgb(scan.reading.skin);
  const hair = ok(ai.hair_hex) ? hexRgb(ai.hair_hex!) : hexRgb(scan.reading.hair);
  const eyes = ok(ai.eyes_hex) ? hexRgb(ai.eyes_hex!) : hexRgb(scan.reading.eyes);
  const { reading, traits } = classify(skin, hair, eyes);
  const season = ai.season ?? reading.season;
  return {
    ...scan,
    reading: { ...reading, season, undertone: ai.undertone ?? reading.undertone, contrast: ai.contrast ?? reading.contrast },
    nuance: ai.nuance ?? nuanceOf(season, traits.value, traits.chroma, traits.contrast),
    gauges: { warmth: traits.warmth, value: traits.value, chroma: traits.chroma, contrast: traits.contrast },
    shape: scan.mode === "mesh" ? scan.shape : ai.face_shape ?? scan.shape,
    names: { skin: skinName(skin), hair: hairName(hair), eyes: eyeName(eyes) },
    ai: { model, conf: Math.round((ai.confidence ?? 0) * 100) / 100, notes: ai.notes ?? "", issues: ai.issues ?? [] },
  };
}

/** Scan history kept on the phone (newest first, at most 40). */
export type ScanEntry = { at: string; season: Season; nuance: Nuance; gauges: FaceScan["gauges"]; skin: string; hair: string; eyes: string; lips: string; shape: FaceShape };
const HKEY = "hov.app.scans";
export function scanHistory(): ScanEntry[] {
  try { return (JSON.parse(localStorage.getItem(HKEY) ?? "[]") as ScanEntry[]).filter((x) => x && x.at); } catch { return []; }
}
export function pushScan(s: FaceScan) {
  try {
    const e: ScanEntry = { at: s.at, season: s.reading.season, nuance: s.nuance, gauges: s.gauges, skin: s.reading.skin, hair: s.reading.hair, eyes: s.reading.eyes, lips: s.lips, shape: s.shape };
    localStorage.setItem(HKEY, JSON.stringify([e, ...scanHistory()].slice(0, 40)));
    window.dispatchEvent(new Event("hov-scan"));
  } catch { /* storage blocked */ }
}
export function dropScan(at: string) {
  try {
    localStorage.setItem(HKEY, JSON.stringify(scanHistory().filter((x) => x.at !== at)));
    window.dispatchEvent(new Event("hov-scan"));
  } catch { /* storage blocked */ }
}

/** Main colour of a garment photo: the centre of the picture, background and shadows left out. */
export function garmentColour(img: HTMLImageElement): RGB | null {
  const c = document.createElement("canvas");
  const n = 96;
  c.width = n;
  c.height = Math.round((img.height / img.width) * n) || n;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  // Background = the colour of the border; keep central pixels far from it.
  const edge: RGB[] = [];
  for (let x = 0; x < c.width; x++) { for (const y of [0, c.height - 1]) { const i = (y * c.width + x) * 4; edge.push([d[i]!, d[i + 1]!, d[i + 2]!]); } }
  const bg = edge.reduce((a, p) => [a[0] + p[0] / edge.length, a[1] + p[1] / edge.length, a[2] + p[2] / edge.length] as RGB, [0, 0, 0] as RGB);
  const bins = new Map<string, { n: number; s: [number, number, number] }>();
  for (let y = Math.floor(c.height * 0.15); y < c.height * 0.85; y++) {
    for (let x = Math.floor(c.width * 0.15); x < c.width * 0.85; x++) {
      const i = (y * c.width + x) * 4;
      const p: RGB = [d[i]!, d[i + 1]!, d[i + 2]!];
      if (dE(p, bg) < 14) continue;
      const k = p.map((v) => v >> 5).join(",");
      const b = bins.get(k) ?? { n: 0, s: [0, 0, 0] };
      b.n++;
      b.s[0] += p[0]; b.s[1] += p[1]; b.s[2] += p[2];
      bins.set(k, b);
    }
  }
  const top = [...bins.values()].sort((a, b) => b.n - a.n)[0];
  return top ? [top.s[0] / top.n, top.s[1] / top.n, top.s[2] / top.n] : null;
}

/** How well a colour suits a season (0–100): close to the palette, far from the colours to avoid. */
export function colourFit(c: RGB, palette: string[], avoid: string[]): { score: number; best: string } {
  const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  let best = palette[0]!, bd = 1e9;
  for (const h of palette) { const v = dE(c, rgb(h)); if (v < bd) { bd = v; best = h; } }
  const ad = Math.min(...avoid.map((h) => dE(c, rgb(h))));
  const score = Math.round(clamp(100 - bd * 2.1 + (ad < 14 ? -25 : 0), 0, 100));
  return { score, best };
}
export { hexRgb };
function hexRgb(h: string): RGB { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

// ——— Colours from a photo, the precise way (shop › Your colours from a photo) ———
const HAIR_MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite";
/* eslint-disable @typescript-eslint/no-explicit-any */
let segP: Promise<any> | null = null;
/** MediaPipe hair segmenter (0.8 MB): marks every hair pixel of the photo. */
export function getHairSeg(): Promise<any> {
  segP ??= (async () => {
    await getLandmarker().catch(() => null); // loads the same vision bundle
    const v = (window as any).__hovVision;
    if (!v?.ImageSegmenter) throw new Error("no-segmenter");
    const files = await v.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
    const opts = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: HAIR_MODEL, delegate }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false });
    try { return await v.ImageSegmenter.createFromOptions(files, opts("GPU")); } catch { return await v.ImageSegmenter.createFromOptions(files, opts("CPU")); }
  })().catch((e) => { segP = null; throw e; });
  return segP;
}
/** Hair mask of a canvas (1 = hair), same size as the canvas; null when the model is not there. */
export async function hairMask(c: HTMLCanvasElement): Promise<Uint8Array | null> {
  try {
    const seg = await getHairSeg();
    const r = seg.segment(c);
    const m = r?.categoryMask;
    if (!m) return null;
    const src: Uint8Array = m.getAsUint8Array();
    const mw: number = m.width, mh: number = m.height;
    const out = new Uint8Array(c.width * c.height);
    for (let y = 0; y < c.height; y++) {
      const sy = Math.min(mh - 1, Math.floor((y / c.height) * mh)) * mw;
      for (let x = 0; x < c.width; x++) out[y * c.width + x] = src[sy + Math.min(mw - 1, Math.floor((x / c.width) * mw))]! > 0 ? 1 : 0;
    }
    m.close?.(); r.close?.();
    return out;
  } catch { return null; }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Point inside a polygon (normalised coordinates). */
function inPoly(x: number, y: number, poly: Pt[]): boolean {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) ins = !ins;
  }
  return ins;
}
const EYE_L = [33, 160, 159, 158, 133, 153, 145, 144], EYE_R = [263, 387, 386, 385, 362, 380, 374, 373];
const BROW_L = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46], BROW_R = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
const LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const NOSTRILS = [98, 97, 2, 326, 327, 294, 278, 48, 64];

export type PhotoColours = { skin: RGB; hair: RGB | null; eyes: RGB | null; skinAt: Pt; hairAt: Pt | null; eyesAt: Pt | null; skinN: number; hairN: number };

/** Median of the pixels whose brightness is between two quantiles; also the pixel of that set nearest the median. */
function pick(px: { c: RGB; x: number; y: number }[], lo: number, hi: number, near?: Pt): { c: RGB; at: Pt } | null {
  if (px.length < 12) return null;
  const s = [...px].sort((a, b) => lum(a.c) - lum(b.c));
  const part = s.slice(Math.floor(s.length * lo), Math.max(Math.floor(s.length * lo) + 1, Math.floor(s.length * hi)));
  const med = [0, 1, 2].map((k) => { const v = part.map((p) => p.c[k]!).sort((m, n) => m - n); return v[v.length >> 1]!; }) as RGB;
  let best = part[0]!, bd = Infinity;
  for (const p of part) {
    const d = Math.hypot(p.c[0] - med[0], p.c[1] - med[1], p.c[2] - med[2]) + (near ? Math.hypot(p.x - near.x, p.y - near.y) * 120 : 0);
    if (d < bd) { bd = d; best = p; }
  }
  return { c: med, at: { x: best.x, y: best.y } };
}

/**
 * Skin, hair and eyes of a photo from the face map and the hair mask: the skin is every pixel of the face oval that is
 * not eyes, brows, lips, nostrils or hair (the lit part, without shadows and shine); the hair is every pixel of the mask
 * outside the face (the lit part too: dyed and red hair keep their real colour).
 */
export function photoColours(c: HTMLCanvasElement, lm: Pt[], mask: Uint8Array | null): PhotoColours | null {
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g || lm.length < 468) return null;
  const W = c.width, H = c.height;
  const d = g.getImageData(0, 0, W, H).data;
  const P = (i: number) => lm[i]!;
  const poly = (ix: number[]) => ix.map(P);
  const oval = poly(FACE_OVAL), holes = [poly(EYE_L), poly(EYE_R), poly(BROW_L), poly(BROW_R), poly(LIPS), poly(NOSTRILS)];
  // Box of the face, a little larger, to keep loops short.
  const xs = oval.map((p) => p.x), ys = oval.map((p) => p.y);
  const bx0 = Math.max(0, Math.floor(Math.min(...xs) * W)), bx1 = Math.min(W - 1, Math.ceil(Math.max(...xs) * W));
  const by0 = Math.max(0, Math.floor(Math.min(...ys) * H)), by1 = Math.min(H - 1, Math.ceil(Math.max(...ys) * H));
  const step = Math.max(1, Math.round(Math.max(W, H) / 450));
  const skin: { c: RGB; x: number; y: number }[] = [];
  for (let y = by0; y <= by1; y += step) for (let x = bx0; x <= bx1; x += step) {
    const nx = x / W, ny = y / H;
    if (!inPoly(nx, ny, oval) || holes.some((h) => inPoly(nx, ny, h))) continue;
    if (mask && mask[y * W + x]) continue;
    const i = (y * W + x) * 4;
    skin.push({ c: [d[i]!, d[i + 1]!, d[i + 2]!], x: nx, y: ny });
  }
  // The lit skin people see, without the shine. With a strong side light (half the face in shadow) the lit part is
  // much brighter than the middle: then only the upper part of the light counts.
  const spread = (px: { c: RGB }[]) => { if (px.length < 12) return 0; const l = px.map((p) => lum(p.c)).sort((a, b) => a - b); return l[Math.floor(l.length * 0.9)]! - l[Math.floor(l.length * 0.3)]!; };
  // The pin goes on the cheek that has more light.
  const cheekL = (i: number) => { const p = P(i), x = Math.round(p.x * W), y = Math.round(p.y * H), k = (y * W + x) * 4; return lum([d[k]!, d[k + 1]!, d[k + 2]!]); };
  const cheek = cheekL(50) >= cheekL(280) ? P(50) : P(280);
  const sk = spread(skin) > 55 ? pick(skin, 0.78, 0.96, cheek) : pick(skin, 0.45, 0.88, cheek);
  if (!sk) return null;
  let hair: { c: RGB; at: Pt } | null = null, hairN = 0;
  if (mask) {
    const px: { c: RGB; x: number; y: number }[] = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
      if (!mask[y * W + x]) continue;
      // Away from the edges of the mask (blurred, mixed with the background).
      const e = step * 3;
      if (!mask[Math.max(0, y - e) * W + x] || !mask[Math.min(H - 1, y + e) * W + x] || !mask[y * W + Math.max(0, x - e)] || !mask[y * W + Math.min(W - 1, x + e)]) continue;
      const i = (y * W + x) * 4;
      px.push({ c: [d[i]!, d[i + 1]!, d[i + 2]!], x: x / W, y: y / H });
    }
    hairN = px.length;
    const top = P(10);
    hair = spread(px) > 55 ? pick(px, 0.68, 0.96, { x: top.x, y: top.y - 0.05 }) : pick(px, 0.4, 0.9, { x: top.x, y: top.y - 0.05 });
  }
  // Eyes: the iris ring, lower part, without the shine.
  let eyes: { c: RGB; at: Pt } | null = null;
  if (lm.length > 476) {
    const ir: { c: RGB; x: number; y: number }[] = [];
    for (const [ctr, edge] of [[468, 469], [473, 474]] as const) {
      const c0 = P(ctr), rad = Math.hypot((P(edge).x - c0.x) * W, (P(edge).y - c0.y) * H);
      for (let a = 0; a < 360; a += 12) for (const f of [0.55, 0.75]) {
        const x = Math.round(c0.x * W + Math.cos((a * Math.PI) / 180) * rad * f), y = Math.round(c0.y * H + Math.sin((a * Math.PI) / 180) * rad * f);
        if (x < 0 || y < 0 || x >= W || y >= H || Math.sin((a * Math.PI) / 180) < -0.3) continue;
        const i = (y * W + x) * 4;
        ir.push({ c: [d[i]!, d[i + 1]!, d[i + 2]!], x: x / W, y: y / H });
      }
    }
    eyes = pick(ir, 0.3, 0.85, P(468));
    if (eyes) eyes.at = P(468);
  }
  return { skin: sk.c, hair: hair?.c ?? null, eyes: eyes?.c ?? null, skinAt: sk.at, hairAt: hair?.at ?? null, eyesAt: eyes?.at ?? null, skinN: skin.length, hairN };
}

/** The colour around a tap: the pixels near it that look like the tapped spot, lit part, median (manual correction). */
export function colourAt(c: HTMLCanvasElement, p: Pt): RGB | null {
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  const W = c.width, H = c.height, r = Math.max(6, Math.round(Math.max(W, H) / 28));
  const x0 = Math.max(0, Math.round(p.x * W) - r), y0 = Math.max(0, Math.round(p.y * H) - r);
  const w = Math.min(W - x0, r * 2 + 1), h = Math.min(H - y0, r * 2 + 1);
  if (w <= 0 || h <= 0) return null;
  const d = g.getImageData(x0, y0, w, h).data;
  const ctr = robust(patch(g, W, H, p, 3), 0.2, 0.8);
  if (!ctr) return null;
  const same: { c: RGB; x: number; y: number }[] = [];
  for (let i = 0; i < d.length; i += 4) { const col: RGB = [d[i]!, d[i + 1]!, d[i + 2]!]; if (dE(col, ctr) < 16) same.push({ c: col, x: 0, y: 0 }); }
  return pick(same, 0.35, 0.9)?.c ?? ctr;
}
