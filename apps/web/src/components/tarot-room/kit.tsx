"use client";
import type { Reading } from "@/lib/brain/tarot-read";
import { drawnAt, type Figure, FIGURES } from "@/lib/spread-figures";
import { boundsOf, type Room, type SpreadPos, type Topic } from "@/lib/spreads";
import { cn } from "@/lib/cn";
import type { Way } from "@/lib/tarot-rooms";

export type { Reading };
export type Drawn = { n: number; rev: boolean };
/** A card beyond the spread (N88): jumped out, explains another, bottom of the deck. */
export type Extra = Drawn & { kind: "jump" | "clear" | "under"; of?: number };
export type Face = { n: number; name: string; img: string };
export type Step = "setup" | "clean" | "own" | "shuffle" | "cut" | "draw" | "turn" | "read";

/** Buttons of the room. */
export { ROOM_BTN } from "./room-btn";
export const ROOM_GHOST = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/25 px-5 text-center text-[16px] leading-tight transition-colors hover:border-[#C9A46A] disabled:opacity-40";

/** True chance: the browser's own generator, not Math.random. */
export const chance = (max: number) => { const lim = Math.floor(4294967296 / max) * max, b = new Uint32Array(1); do crypto.getRandomValues(b); while (b[0]! >= lim); return b[0]! % max; };
export function shuffle(a: number[]) { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = chance(i + 1); [o[i], o[j]] = [o[j]!, o[i]!]; } return o; }

/** The cards in the deck: 22, 78, or the 56 minor ones (23–78). */
export const packOf = (size: number, minors?: boolean) => Array.from({ length: minors ? 56 : size }, (_, i) => i + (minors ? 23 : 1));

/** The reading under way, kept only in this tab (sessionStorage, gone when it closes): leave the room or go to sign in, and take it up where it was (D45). */
export type Kept = { spread: string; topic: Topic; size: 22 | 78; rev: boolean; q: string; drawn: Drawn[]; back?: boolean; way?: Way; me?: number; names?: [string, string]; own?: boolean; clean?: boolean; asks?: string[]; extra?: Extra[]; under?: Drawn | null; /** N91: the deck it was read with, its place in «My tarot readings», the paid texts it has. */ deck?: string; log?: string; deep?: Partial<Record<"deep" | "deeper" | "talk", string>> };
const KEY = (r: Room) => `hov.room.${r}`;
export function kept(r: Room): Kept | null { try { const k = JSON.parse(sessionStorage.getItem(KEY(r)) ?? "null") as Kept | null; return k && typeof k.spread === "string" && Array.isArray(k.drawn) && k.drawn.length > 0 && k.drawn.every((c) => c.n >= 1 && c.n <= 78) ? k : null; } catch { return null; } }
export function keep(r: Room, k: Kept | null) { try { if (k) sessionStorage.setItem(KEY(r), JSON.stringify(k)); else sessionStorage.removeItem(KEY(r)); } catch { /* storage closed */ } }

/** The lines of a drawn spread (G44), inside an svg. `sx`, `sy` = the step from a card to the next, `ox`, `oy` = the middle of the place 0, 0. */
export function FigureLines({ figure, sx, sy, ox, oy, w = 1.4, live }: { figure: Figure; sx: number; sy: number; ox: number; oy: number; w?: number; /** Draws itself. */ live?: boolean }) {
  const f = FIGURES[figure], line = (d: string, i: number, main: boolean) => <path key={`${main}${i}`} d={drawnAt(d, sx, sy, ox, oy)} pathLength={live ? 1 : undefined} strokeWidth={main ? w : w * 0.6} strokeOpacity={main ? 0.85 : 0.42} className={live ? "hov-figure" : undefined} style={live ? { animationDelay: `${(main ? 0 : 0.5) + i * 0.25}s` } : undefined} />;
  return (
    <g fill="none" stroke="#C9A46A" strokeLinecap="round" strokeLinejoin="round">
      {f.soft.map((d, i) => line(d, i, false))}{f.main.map((d, i) => line(d, i, true))}
      {live && f.dots.map(([x, y], i) => <circle key={i} cx={(ox + x * sx).toFixed(1)} cy={(oy + y * sy).toFixed(1)} r={3.2} fill="#F3DFAE" stroke="none" className="hov-figure-dot" style={{ animationDelay: `${1.6 + i * 0.2}s` }} />)}
    </g>
  );
}

/** The drawing of a spread, for lists and guides. */
export function SpreadMap({ pos, on, className, figure }: { pos: SpreadPos[]; on?: boolean; className?: string; figure?: Figure }) {
  const b = boundsOf(pos), w = 10, h = 15, gx = 1.16, gy = 1.12, W = ((b.w - 1) * gx + 1) * w, H = ((b.h - 1) * gy + 1) * h;
  return (
    <svg aria-hidden viewBox={`-1 -1 ${(W + 2).toFixed(1)} ${(H + 2).toFixed(1)}`} className={className}>
      {figure && <FigureLines figure={figure} sx={gx * w} sy={gy * h} ox={(-0.5 - b.x0) * gx * w + w / 2} oy={(-0.5 - b.y0) * gy * h + h / 2} w={0.9} />}
      {pos.map((p, i) => { const x = (p.x - 0.5 - b.x0) * gx * w, y = (p.y - 0.5 - b.y0) * gy * h; return <rect key={i} x={x.toFixed(1)} y={y.toFixed(1)} width={w} height={h} rx="1.4" transform={p.r ? `rotate(${p.r} ${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)})` : undefined} className={cn("transition-colors", on ? "fill-[#C9A46A]/35 stroke-[#F0D9A4]" : "fill-white/5 stroke-[#C9A46A]/70")} strokeWidth=".7" />; })}
    </svg>
  );
}

/** Where every card of a spread goes on a table of w × h pixels. */
export function layout(pos: SpreadPos[], w: number, h: number, ratio: number, max = 190) {
  const b = boundsOf(pos, ratio), gx = 1.14, gy = 1.1, cw = Math.max(34, Math.min(max, w / ((b.w - 1) * gx + 1), (h * ratio) / ((b.h - 1) * gy + 1))), ch = cw / ratio;
  const W = ((b.w - 1) * gx + 1) * cw, H = ((b.h - 1) * gy + 1) * ch;
  return { cw, ch, sx: gx * cw, sy: gy * ch, ox: (w - W) / 2 + (-0.5 - b.x0) * gx * cw + cw / 2, oy: (h - H) / 2 + (-0.5 - b.y0) * gy * ch + ch / 2, spots: pos.map((p) => ({ left: (w - W) / 2 + (p.x - 0.5 - b.x0) * gx * cw, top: (h - H) / 2 + (p.y - 0.5 - b.y0) * gy * ch, r: p.r ?? 0 })) };
}

/** A soft rustle of cards, made on the spot (no file), only when the sound is on. */
let ac: AudioContext | null = null;
export function rustle(on: boolean, long = 0.09, vol = 0.05) {
  if (!on) return;
  try {
    ac ??= new AudioContext();
    const n = Math.floor(ac.sampleRate * long), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = "bandpass"; f.frequency.value = 2600 + Math.random() * 1400; f.Q.value = 0.8; g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  } catch { /* no sound on this device */ }
}
