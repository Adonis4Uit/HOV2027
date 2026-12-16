import type * as T from "three";

/** Cloth as the light sees it: each fabric has its own weave (a normal map drawn in the browser), sheen and gloss. */
export const FABRICS = ["cotton", "linen", "silk", "satin", "velvet", "wool", "tweed", "herringbone", "denim", "knit", "leather", "patent", "chiffon", "sequin", "metal", "pearl"] as const;
export type Fabric = (typeof FABRICS)[number];
export const PATTERNS = ["none", "pinstripe", "stripe", "check", "houndstooth", "polka"] as const;
export type Pattern = (typeof PATTERNS)[number];

type Spec = { rough: number; metal?: number; sheen?: number; sheenRough?: number; coat?: number; coatRough?: number; weave: "plain" | "twill" | "herring" | "knit" | "satin" | "noise" | "grain" | "sequin" | "none"; tile: number; bump: number; opacity?: number; fleck?: number };
const SPEC: Record<Fabric, Spec> = {
  cotton: { rough: 0.86, sheen: 0.25, weave: "plain", tile: 0.04, bump: 0.5 },
  linen: { rough: 0.92, sheen: 0.15, weave: "plain", tile: 0.055, bump: 0.9, fleck: 0.06 },
  silk: { rough: 0.4, sheen: 0.9, sheenRough: 0.3, weave: "satin", tile: 0.03, bump: 0.12 },
  satin: { rough: 0.36, sheen: 1, sheenRough: 0.3, coat: 0.08, coatRough: 0.4, weave: "satin", tile: 0.03, bump: 0.1 },
  velvet: { rough: 1, sheen: 1, sheenRough: 0.85, weave: "noise", tile: 0.03, bump: 0.35 },
  wool: { rough: 0.96, sheen: 0.55, sheenRough: 0.7, weave: "twill", tile: 0.05, bump: 0.7 },
  tweed: { rough: 1, sheen: 0.4, weave: "plain", tile: 0.07, bump: 1, fleck: 0.22 },
  herringbone: { rough: 0.97, sheen: 0.45, weave: "herring", tile: 0.06, bump: 0.95, fleck: 0.1 },
  denim: { rough: 0.82, sheen: 0.2, weave: "twill", tile: 0.045, bump: 0.8, fleck: 0.16 },
  knit: { rough: 0.95, sheen: 0.5, sheenRough: 0.7, weave: "knit", tile: 0.06, bump: 1.1 },
  leather: { rough: 0.42, coat: 0.4, coatRough: 0.35, weave: "grain", tile: 0.035, bump: 0.12 },
  patent: { rough: 0.12, coat: 1, coatRough: 0.04, weave: "none", tile: 0.1, bump: 0 },
  chiffon: { rough: 0.6, sheen: 0.5, weave: "plain", tile: 0.025, bump: 0.3, opacity: 0.58 },
  sequin: { rough: 0.22, metal: 0.85, weave: "sequin", tile: 0.045, bump: 1.4 },
  metal: { rough: 0.24, metal: 1, weave: "none", tile: 0.1, bump: 0 },
  pearl: { rough: 0.22, sheen: 1, coat: 0.8, coatRough: 0.15, weave: "none", tile: 0.1, bump: 0 },
};
/** Older pieces name their finish with these words. */
const ALIAS: Record<string, Fabric> = { matte: "cotton" };
export const fabricOfFinish = (f: string | null | undefined): Fabric => ((FABRICS as readonly string[]).includes(f ?? "") ? (f as Fabric) : (ALIAS[f ?? ""] ?? "cotton"));

const SIZE = 256;
const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function noiseField(cells: number, seed: number) {
  const r = rnd(seed), g = Array.from({ length: cells * cells }, () => r());
  return (u: number, v: number) => {
    const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (a: number, b: number) => g[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)]!;
    return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy;
  };
}
function heightOf(weave: Spec["weave"]): ((u: number, v: number) => number) | null {
  const n1 = noiseField(24, 7), n2 = noiseField(64, 19), PI = Math.PI;
  switch (weave) {
    case "plain": { const f = 14; return (u, v) => { const x = u * f, y = v * f, fx = x - Math.floor(x), fy = y - Math.floor(y), over = (Math.floor(x) + Math.floor(y)) % 2 === 0; return (over ? Math.sin(PI * fx) * (0.6 + 0.4 * Math.sin(PI * fy)) : Math.sin(PI * fy) * (0.6 + 0.4 * Math.sin(PI * fx))) * 0.85 + n2(u, v) * 0.15; }; }
    case "twill": return (u, v) => (0.5 + 0.5 * Math.sin(2 * PI * 12 * (u + v))) * (0.78 + 0.22 * Math.sin(2 * PI * 48 * (u - v))) * 0.85 + n2(u, v) * 0.15;
    case "herring": return (u, v) => { const band = Math.floor(u * 6), d = band % 2 ? 1 : -1, fu = u * 6 - band; return (0.5 + 0.5 * Math.sin(2 * PI * 12 * (v + d * fu / 6 * 2))) * (0.9 - 0.5 * Math.pow(Math.abs(fu - 0.5) * 2, 8)) + n2(u, v) * 0.12; };
    case "knit": return (u, v) => { const x = u * 10, fx = x - Math.floor(x), y = v * 14 + (fx < 0.5 ? fx : 1 - fx) * 1.3; return Math.sin(PI * fx) * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(2 * PI * y))); };
    case "satin": return (u, v) => 0.5 + 0.2 * Math.sin(2 * PI * 40 * u) + 0.1 * n1(u, v);
    case "noise": return (u, v) => n2(u, v) * 0.7 + n1(u, v) * 0.3;
    case "grain": return (u, v) => { const a = n1(u, v), b = n2(u, v); return (1 - Math.abs(2 * a - 1)) * 0.7 + b * 0.3; };
    case "sequin": { const r = rnd(3), tilt = Array.from({ length: 64 }, () => [(r() - 0.5) * 1.6, (r() - 0.5) * 1.6] as const); return (u, v) => { const row = Math.floor(v * 8), x = u * 8 + (row % 2) * 0.5, col = Math.floor(x), fx = x - col - 0.5, fy = v * 8 - row - 0.5; if (fx * fx + fy * fy > 0.22) return 0; const t = tilt[((row * 8 + (col % 8)) % 64 + 64) % 64]!; return 0.6 + fx * t[0] + fy * t[1]; }; }
    default: return null;
  }
}
const normalCache = new Map<string, HTMLCanvasElement>();
function normalCanvas(weave: Spec["weave"]): HTMLCanvasElement | null {
  const hit = normalCache.get(weave);
  if (hit) return hit;
  const h = heightOf(weave);
  if (!h) return null;
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(SIZE, SIZE), H = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) H[y * SIZE + x] = h(x / SIZE, y / SIZE);
  const at = (x: number, y: number) => H[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)]!;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), o = (y * SIZE + x) * 4;
    img.data[o] = (-dx / l) * 127 + 128; img.data[o + 1] = (dy / l) * 127 + 128; img.data[o + 2] = (1 / l) * 127 + 128; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  normalCache.set(weave, c);
  return c;
}
const mix = (a: string, b: string, t: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i]! - v) * t)).join(",")})`; };
/** The colours of a pattern (or the flecks of a rough cloth), one repeat. */
function colourCanvas(color: string, second: string, pattern: Pattern, fleck: number, weave: Spec["weave"]): HTMLCanvasElement | null {
  if (pattern === "none" && !fleck) return null;
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = color;
  g.fillRect(0, 0, SIZE, SIZE);
  g.fillStyle = second;
  if (pattern === "pinstripe") for (let x = 0; x < SIZE; x += 64) g.fillRect(x + 30, 0, 4, SIZE);
  else if (pattern === "stripe") for (let x = 0; x < SIZE; x += 64) g.fillRect(x, 0, 32, SIZE);
  else if (pattern === "check") { g.globalAlpha = 0.5; for (let x = 0; x < SIZE; x += 64) { g.fillRect(x, 0, 32, SIZE); g.fillRect(0, x, SIZE, 32); } g.globalAlpha = 1; }
  else if (pattern === "houndstooth") { const q = SIZE / 16; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((((x - y) % 4) + 4) % 4 < 2 ? x % 8 < 4 : y % 8 < 4) g.fillRect(x * q, y * q, q, q); }
  else if (pattern === "polka") for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 64 + (y % 2 ? 48 : 16), y * 64 + 32, 13, 0, Math.PI * 2); g.fill(); }
  if (fleck) {
    const r = rnd(11);
    if (weave === "twill") { g.strokeStyle = mix(color, "#ffffff", 0.55); g.globalAlpha = fleck * 2; g.lineWidth = 1.2; for (let k = -SIZE; k < SIZE; k += 21.33) { g.beginPath(); g.moveTo(k, SIZE); g.lineTo(k + SIZE, 0); g.stroke(); } g.globalAlpha = 1; }
    for (let k = 0; k < 2600; k++) { g.fillStyle = mix(color, r() > 0.5 ? "#ffffff" : "#000000", 0.25 + r() * 0.5); g.globalAlpha = fleck * (0.6 + r()); g.fillRect(r() * SIZE, r() * SIZE, 1 + r() * 2.2, 1 + r() * 2.2); }
    g.globalAlpha = 1;
  }
  return c;
}

/** A material for one piece of clothing. Texture coordinates are in metres, so every weave keeps its true size. */
export function clothMaterial(THREE: typeof T, o: { color: string; color2?: string | null; fabric: Fabric; pattern?: Pattern | null }, keep: T.Texture[]): T.MeshPhysicalMaterial {
  const s = SPEC[o.fabric] ?? SPEC.cotton, pattern = o.pattern && (PATTERNS as readonly string[]).includes(o.pattern) ? o.pattern : "none";
  const base = new THREE.Color(o.color);
  const m = new THREE.MeshPhysicalMaterial({ color: base, roughness: s.rough, metalness: s.metal ?? 0, sheen: s.sheen ?? 0, sheenRoughness: s.sheenRough ?? 0.5, sheenColor: base.clone().lerp(new THREE.Color(0xffffff), o.fabric === "velvet" ? 0.25 : 0.45), clearcoat: s.coat ?? 0, clearcoatRoughness: s.coatRough ?? 0.3, side: THREE.DoubleSide });
  if (o.fabric === "pearl") { m.iridescence = 0.6; m.iridescenceIOR = 1.6; }
  if (s.opacity) { m.transparent = true; m.opacity = s.opacity; m.depthWrite = false; }
  const tex = (c: HTMLCanvasElement, srgb: boolean, tile: number) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / tile, 1 / tile);
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    keep.push(t);
    return t;
  };
  const n = normalCanvas(s.weave);
  if (n && s.bump) { m.normalMap = tex(n, false, s.tile); m.normalScale = new THREE.Vector2(s.bump, s.bump); }
  const second = o.color2 && /^#[0-9a-f]{6}$/i.test(o.color2) ? o.color2 : "#" + base.clone().lerp(new THREE.Color(base.getHSL({ h: 0, s: 0, l: 0 }).l > 0.5 ? 0x000000 : 0xffffff), 0.6).getHexString();
  const cc = colourCanvas("#" + base.getHexString(), second, pattern as Pattern, s.fleck ?? 0, s.weave);
  if (cc) { m.map = tex(cc, true, pattern === "none" ? s.tile * 1.7 : 0.08); m.color.set(0xffffff); }
  return m;
}
