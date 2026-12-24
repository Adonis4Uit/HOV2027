/** The outfit machine (idea V18): which piece goes on which reel, what the colours say together, the picture to keep. Pure functions; the picture is drawn on the phone. */
import type { Sign } from "@hov/astro/zodiac";
import type { ClosetItem, ClosetKind } from "./closet";
import { garmentOf } from "./garments";
import { capsuleOf } from "./venus-looks";
import type { SwatchFx } from "./venus-traits";

export type Ink = { hex: string; name?: string; img?: string; fx?: SwatchFx; hex2?: string };
/** One face of a reel. `type` and `fabric` are keys of the texts «Closet», or the member's own words. */
export type Piece = { id: string; kind: ClosetKind; type: string | null; fabric: string | null; name?: string; ink: Ink; thumb?: string | null };
export const REEL_KINDS: readonly (readonly ClosetKind[])[] = [["top", "outer"], ["bottom", "dress"], ["shoes", "bag", "accessory"]];

/** The twelve pieces of a Venus on three reels; each reel mixes its kinds, so that two coats never follow each other when it can be avoided. */
export function capsuleReels(s: Sign, colours: Ink[]): Piece[][] {
  const all = capsuleOf(s).map((p): Piece => ({ id: p.type, kind: p.kind, type: p.type, fabric: p.fabric, ink: colours[p.colour % colours.length]! }));
  return REEL_KINDS.map((ks) => weave(ks.map((k) => all.filter((p) => p.kind === k))));
}
/** The member's own wardrobe on the same reels, with her photos. */
export function closetReels(items: Pick<ClosetItem, "id" | "name" | "kind" | "type" | "colors" | "fabric" | "thumb">[]): Piece[][] {
  const all = items.map((x): Piece => ({ id: x.id, kind: x.kind, type: x.type ?? null, fabric: x.fabric, name: x.name, ink: { hex: x.colors[0] ?? "#B9B6B1" }, thumb: x.thumb }));
  return REEL_KINDS.map((ks) => weave(ks.map((k) => all.filter((p) => p.kind === k).slice(0, 12))));
}
function weave<T>(groups: T[][]): T[] { const g = groups.map((x) => [...x]).filter((x) => x.length), out: T[] = []; while (g.some((x) => x.length)) { g.sort((a, b) => b.length - a.length); for (const x of g) { const y = x.shift(); if (y) out.push(y); } } return out; }

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0) as [number, number, number];
export const isDark = (h: string) => { const [r, g, b] = rgb(h); return r * 0.3 + g * 0.59 + b * 0.11 < 128; };
function hue(h: string): number | null { const [r, g, b] = rgb(h), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (d < 42 || M < 62) return null; const x = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return (x * 60 + 360) % 360; }
export type Mood = "trio" | "calm" | "accent" | "tone" | "contrast" | "voices";
/** What three colours do together: one colour three times, all quiet, one accent, close tones, opposites, or three voices. */
export function moodOf(hexes: string[]): Mood {
  if (new Set(hexes.map((h) => h.toLowerCase())).size === 1) return "trio";
  const hs = hexes.map(hue).filter((x): x is number => x !== null);
  if (!hs.length) return "calm";
  if (hs.length === 1) return "accent";
  const gap = Math.max(...hs.flatMap((a) => hs.map((b) => { const d = Math.abs(a - b); return Math.min(d, 360 - d); })));
  return gap <= 38 ? "tone" : gap >= 130 ? "contrast" : "voices";
}

const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/** The look as a picture of 1080 × 1350: three pieces on paper, the colours and their names beside them. */
export async function lookPicture(o: { pieces: Piece[]; names: [string, string][]; title: string; sign: string; glyph: string; font: string }): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!, bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#3A1230"); bg.addColorStop(0.6, "#160D14"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = "#F4ECDF"; g.beginPath(); g.roundRect(56, 56, 540, H - 112, 34); g.fill();
  const sizes = [400, 400, 330]; let y = 92;
  for (const [i, p] of o.pieces.entries()) {
    const s = sizes[i]!, x = 56 + (540 - s) / 2, k = s / 100, im = p.thumb ? await load(p.thumb) : p.ink.img ? await load(p.ink.img) : null;
    g.save(); g.translate(x, y);
    if (p.thumb && im) { const r = Math.min(s / im.width, s / im.height), w = im.width * r, h = im.height * r; g.beginPath(); g.roundRect((s - w) / 2, (s - h) / 2, w, h, 20); g.clip(); g.drawImage(im, (s - w) / 2, (s - h) / 2, w, h); }
    else {
      const d = garmentOf(p.type, p.kind), body = new Path2D(d.b), b2 = p.ink.hex2 ?? "#FFFFFF"; g.scale(k, k);
      g.save(); g.clip(body); g.fillStyle = p.ink.hex; g.fillRect(0, 0, 100, 100);
      if (im) { const r = Math.max(100 / im.width, 100 / im.height); g.drawImage(im, (100 - im.width * r) / 2, (100 - im.height * r) / 2, im.width * r, im.height * r); }
      else if (p.ink.fx === "dots" || p.ink.fx === "dots-fine") { const st = p.ink.fx === "dots" ? 9 : 4; g.fillStyle = b2; g.fillRect(0, 0, 100, 100); g.fillStyle = p.ink.hex; for (let a = 0, r = 0; a < 104; a += st, r++) for (let q = r % 2 ? st / 2 : 0; q < 104; q += st) { g.beginPath(); g.arc(q, a, st * 0.28, 0, 7); g.fill(); } }
      else if (p.ink.fx) { const l = g.createLinearGradient(0, 10, 100, 90); l.addColorStop(0.1, p.ink.hex); l.addColorStop(0.46, b2); l.addColorStop(0.66, p.ink.hex); l.addColorStop(0.92, b2); g.fillStyle = l; g.fillRect(0, 0, 100, 100); }
      g.restore(); g.lineJoin = g.lineCap = "round"; g.lineWidth = 0.7; g.strokeStyle = "rgba(20,10,16,.35)"; g.stroke(body); g.lineWidth = 1.1; g.strokeStyle = isDark(p.ink.hex) ? "rgba(255,255,255,.6)" : "rgba(20,10,16,.5)"; g.stroke(new Path2D(d.l));
    }
    g.restore(); y += s + 10;
  }
  const X = 648, MAX = W - X - 56, fit = (t: string, size: number, font: string) => { let s = size; do { g.font = `${s}px ${font}`; s -= 2; } while (g.measureText(t).width > MAX && s > 16); };
  const wrap = (t: string, size: number, lh: number, y0: number) => { g.font = `${size}px ${o.font}`; let line = "", yy = y0; for (const w of t.split(" ")) { const n = line ? `${line} ${w}` : w; if (g.measureText(n).width > MAX && line) { g.fillText(line, X, yy); line = w; yy += lh; } else line = n; } g.fillText(line, X, yy); return yy; };
  g.fillStyle = "#C9A46A"; g.font = `96px ${o.font}`; g.fillText(o.glyph, X, 160); fit(o.sign, 34, o.font); g.fillText(o.sign, X, 226);
  g.fillStyle = "#F4ECDF"; let yy = wrap(o.title, 58, 62, 326) + 92;
  for (const [i, p] of o.pieces.entries()) {
    g.beginPath(); g.arc(X + 30, yy + 6, 30, 0, 7); g.fillStyle = p.ink.hex; g.fill(); g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 2; g.stroke(); yy += 88;
    g.fillStyle = "#F4ECDF"; fit(o.names[i]![0], 38, o.font); g.fillText(o.names[i]![0], X, yy); yy += 40; g.fillStyle = "rgba(244,236,223,.72)"; fit(o.names[i]![1], 25, "system-ui, sans-serif"); g.fillText(o.names[i]![1], X, yy); yy += 74;
  }
  g.fillStyle = "#C9A46A"; fit("HOUSE OF VENUS", 30, o.font); g.fillText("HOUSE OF VENUS", X, H - 96); g.fillStyle = "rgba(244,236,223,.6)"; g.font = "23px system-ui, sans-serif"; g.fillText("houseofvenus.pl", X, H - 62);
  return c;
}
