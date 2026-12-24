import type { ReactNode } from "react";

/** The ten Venuses of the world: her colours and a sign drawn by us in gold (page /venus/goddesses). */
export const GODDESSES = ["inanna", "hathor", "astarte", "aphrodite", "turan", "venus", "lakshmi", "freyja", "oshun", "xochiquetzal"] as const;
export type Goddess = (typeof GODDESSES)[number];
export const GODDESS_COLOURS: Record<Goddess, [string, string, string]> = {
  inanna: ["#1f3f8f", "#d8ab4e", "#a8652b"], hathor: ["#2f9a95", "#dcb253", "#2d6b4f"], astarte: ["#6c2350", "#5b9a94", "#dcc59b"], aphrodite: ["#d99aa4", "#f3ece4", "#e0705a"], turan: ["#8a5a2e", "#f2eee6", "#b9583a"],
  venus: ["#4d6b45", "#efe8dc", "#b84a63"], lakshmi: ["#b3202f", "#e0b14c", "#e58fa8"], freyja: ["#c98224", "#e3bd62", "#a9c7d6"], oshun: ["#e3a81f", "#b88a3a", "#3e7a56"], xochiquetzal: ["#ea7a1c", "#c22a72", "#1f8a5b"],
};
/** The deep background of each panel, from her first colour to the night. */
const NIGHT: Record<Goddess, [string, string]> = { inanna: ["#24489c", "#0b1433"], hathor: ["#1f7772", "#0a2628"], astarte: ["#7b2a5c", "#200b22"], aphrodite: ["#b9707c", "#3b1622"], turan: ["#8f4f33", "#2a120c"], venus: ["#4a6a45", "#121d14"], lakshmi: ["#a51c2b", "#33060f"], freyja: ["#4a6a80", "#141c2b"], oshun: ["#2f6a4a", "#0c2318"], xochiquetzal: ["#a32565", "#2b0a22"] };
const r2 = (n: number) => Math.round(n * 100) / 100, at = (deg: number, r: number, cx = 0, cy = 0) => { const a = ((deg - 90) * Math.PI) / 180; return [r2(cx + Math.cos(a) * r), r2(cy + Math.sin(a) * r)] as const; };
const ring = (n: number, f: (deg: number, i: number) => ReactNode) => Array.from({ length: n }, (_, i) => f((360 / n) * i, i));
const petal = (deg: number, len: number, w: number, from = 0, cx = 0, cy = 0) => { const [bx, by] = at(deg, from, cx, cy), [tx, ty] = at(deg, len, cx, cy), [lx, ly] = at(deg - w, (from + len) * 0.55, cx, cy), [rx, ry] = at(deg + w, (from + len) * 0.55, cx, cy); return `M${bx} ${by}Q${lx} ${ly} ${tx} ${ty}Q${rx} ${ry} ${bx} ${by}Z`; };
const wave = (y: number, w = 86, h = 5, n = 6) => { const s = (w * 2) / n; return `M${-w} ${y}${Array.from({ length: n }, (_, i) => `q${s / 2} ${i % 2 ? h : -h} ${s} 0`).join("")}`; };

const DRAW: Record<Goddess, ReactNode> = {
  // The star of Inanna above the seven gates.
  inanna: <><g transform="translate(0 -48)">{ring(8, (d, i) => <path key={i} d={petal(d, 44, 11, 9)} fill={i % 2 ? "none" : "url(#gg)"} />)}{ring(16, (d) => { const [a, b] = at(d + 11.25, 30), [c, e] = at(d + 11.25, 38); return <path key={d} d={`M${a} ${b}L${c} ${e}`} />; })}<circle r="50" /><circle r="8" fill="url(#gg)" /></g>{Array.from({ length: 7 }, (_, i) => { const w = 78 - i * 10, h = 86 - i * 10.5; return <path key={i} d={`M${-w} 108V${108 - h + w * 0.55}A${w} ${r2(w * 0.55)} 0 0 1 ${w} ${108 - h + w * 0.55}V108`} strokeOpacity={0.45 + i * 0.09} />; })}</>,
  // Horns, sun disc and the mirror.
  hathor: <><circle cy="-52" r="27" fill="url(#gg)" /><path d="M-14 6C-66 -6 -74 -62 -52 -98C-54 -62 -44 -28 0 -18C44 -28 54 -62 52 -98C74 -62 66 -6 14 6Z" /><path d="M-9 6H9V24H-9Z" />{[0, 1, 2].map((i) => <g key={i}><path d={`M-30 ${40 + i * 15}H30`} />{[-20, -7, 7, 20].map((x) => <circle key={x} cx={x} cy={40 + i * 15} r="3.6" fill="url(#gg)" />)}</g>)}<path d="M-24 24C-34 44 -30 78 -9 84H9C30 78 34 44 24 24Z" /><path d="M-5 84V112H5V84" /></>,
  // Crescent and star over a ship.
  astarte: <><path d="M-34 -70A40 40 0 1 0 34 -70A33 33 0 1 1 -34 -70Z" fill="url(#gg)" />{ring(6, (d, i) => <path key={i} d={petal(d, 15, 14, 2, 0, -74)} fill="url(#gg)" />)}<path d="M-66 44C-62 68 -40 76 0 76S62 68 70 34C58 46 50 50 34 52H-34C-52 52 -60 50 -66 44Z" /><path d="M0 52V-14M0 -14C34 -6 36 26 30 44H0ZM0 -8C-24 2 -26 26 -22 44H0" /><path d={wave(90)} /><path d={wave(100, 70)} strokeOpacity=".6" /><path d={wave(110, 52)} strokeOpacity=".35" /></>,
  // The shell and the pearl.
  aphrodite: <><path d="M0 62C-22 62 -30 52 -34 44C-78 30 -92 -16 -72 -52C-52 -86 -22 -94 0 -94S52 -86 72 -52C92 -16 78 30 34 44C30 52 22 62 0 62Z" />{[-66, -46, -28, -12, 0, 12, 28, 46, 66].map((d) => { const [x, y] = at(d, 118 - Math.abs(d) * 0.42, 0, 26); return <path key={d} d={`M0 46Q${r2(x * 0.42)} ${r2(y * 0.3 + 10)} ${x} ${y}`} strokeOpacity=".8" />; })}<circle cy="40" r="11" fill="url(#gp)" stroke="none" /><path d={wave(84)} /><path d={wave(95, 72)} strokeOpacity=".6" /><path d={wave(106, 54)} strokeOpacity=".35" /></>,
  // The bronze mirror with the swan.
  turan: <><circle cy="-28" r="62" /><circle cy="-28" r="55" strokeOpacity=".6" />{ring(40, (d) => { const [x, y] = at(d, 58.5, 0, -28); return <circle key={d} cx={x} cy={y} r="1.5" fill="#E8CB8F" stroke="none" />; })}<path d="M-34 -8C-30 14 14 18 32 -2C40 -12 38 -24 30 -30C32 -16 16 -12 4 -16C-6 -20 -6 -34 2 -44C10 -54 8 -66 -4 -66C-14 -66 -18 -58 -16 -52L-26 -48C-20 -46 -14 -46 -12 -50C-10 -42 -22 -32 -34 -8Z" fill="url(#gg)" /><path d="M-8 -6C4 -2 18 -6 26 -16M-14 -10C-4 -16 8 -16 20 -14" stroke="#2a120c" strokeWidth="1.2" /><path d="M-10 34L-7 44H7L10 34M-6 44C-8 70 -6 92 -4 104H4C6 92 8 70 6 44" /><circle cy="110" r="5" fill="url(#gg)" /></>,
  // Myrtle around Caesar's pearls.
  venus: <>{ring(26, (d, i) => (d > 168 && d < 192 ? null : <path key={i} d={petal(d + (i % 2 ? 9 : -9), 92, 5.4, 66)} fill={i % 2 ? "url(#gg)" : "none"} />))}<circle r="70" strokeOpacity=".5" />{[52, 41, 30, 19].map((r, k) => ring(Math.round(r * 0.52), (d, i) => (d > 118 && d < 242 && k < 3 ? null : (() => { const [x, y] = at(d + 180, r, 0, -8); return <circle key={`${k}${i}`} cx={x} cy={y} r={3.9 - k * 0.3} fill="url(#gp)" stroke="none" />; })())))}<path d="M0 -20L8 -6L0 14L-8 -6Z" fill="url(#gg)" /></>,
  // The lotus and the lamps.
  lakshmi: <><g transform="translate(0 6)">{[-78, 78, -56, 56].map((d) => <path key={d} d={petal(d, 84, 15, 4, 0, 30)} strokeOpacity=".75" />)}{[-34, 34].map((d) => <path key={d} d={petal(d, 98, 14, 4, 0, 30)} fill="#33060f" />)}<path d={petal(0, 116, 13, 4, 0, 30)} fill="url(#gg)" />{[-16, 16].map((d) => <path key={d} d={petal(d, 104, 9, 4, 0, 30)} strokeOpacity=".9" />)}</g><path d={wave(48, 78, 4)} strokeOpacity=".7" />{[-60, -30, 0, 30, 60].map((x) => <g key={x} transform={`translate(${x} 92)`}><path d="M-11 0Q0 13 11 0Z" fill="url(#gg)" /><path d="M0 -3Q-6 -11 0 -19Q6 -11 0 -3Z" fill="url(#gp)" stroke="none" /></g>)}</>,
  // Falcon feathers and the necklace.
  freyja: <>{[-1, 1].map((s) => <g key={s} transform={`scale(${s} 1)`}>{Array.from({ length: 8 }, (_, i) => <path key={i} d={petal(38 + i * 15, 96 - i * 5, 4.8, 22, 4, -56)} fill={i % 2 ? "none" : "url(#gg)"} fillOpacity=".55" />)}</g>)}<path d="M-46 -40C-46 24 -22 50 0 50S46 24 46 -40" /><path d="M-38 -40C-38 14 -18 38 0 38S38 14 38 -40" strokeOpacity=".7" />{[-62, -38, -15, 15, 38, 62].map((d) => { const [x, y] = at(180 + d, 58, 0, -10); return <path key={d} d={petal(180 + d * 0.5, 24, 24, 0, x, y - 2)} fill="url(#ga)" />; })}<path d={petal(180, 46, 20, 0, 0, 48)} fill="url(#ga)" /></>,
  // The fan and the river.
  oshun: <><circle cy="-34" r="56" />{ring(24, (d, i) => <path key={i} d={petal(d, 54, 6, 20, 0, -34)} fill={i % 2 ? "url(#gg)" : "none"} />)}<circle cy="-34" r="17" fill="url(#gp)" /><path d="M-4 22L-3 62H3L4 22" />{[70, 80, 90, 100, 110].map((y, i) => <path key={y} d={wave(y, 86 - i * 6, 5, 6)} strokeOpacity={1 - i * 0.16} />)}</>,
  // The butterfly on the marigold.
  xochiquetzal: <><g transform="translate(0 -34)">{[-1, 1].map((s) => <g key={s} transform={`scale(${s} 1)`}><path d="M3 -2C16 -50 62 -66 78 -44C90 -24 62 4 6 6Z" fill="url(#gg)" fillOpacity=".7" /><path d="M5 10C36 6 62 20 56 42C48 62 14 48 4 16Z" /><circle cx="54" cy="-34" r="9" /><circle cx="34" cy="28" r="6" /><path d="M8 0L66 -40M10 4L70 -20M8 14L44 40" strokeOpacity=".6" /></g>)}<path d="M0 -16C-5 -4 -5 24 0 40C5 24 5 -4 0 -16Z" fill="url(#gp)" /><path d="M0 -16C-4 -30 -14 -36 -22 -38M0 -16C4 -30 14 -36 22 -38" /></g><g transform="translate(0 66)">{[44, 33, 22].map((r, k) => ring(18 - k * 4, (d, i) => <path key={`${k}${i}`} d={petal(d + k * 9, r, 10 + k * 3, r * 0.3)} fill={k === 1 ? "url(#ga)" : "none"} />))}<circle r="6" fill="url(#gg)" /></g></>,
};
export function GoddessArt({ k, className }: { k: Goddess; className?: string }) {
  const id = `go-${k}`, [a, b] = NIGHT[k];
  const own = (n: string) => `${id}-${n}`;
  return (
    <svg viewBox="-100 -124 200 252" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={own("bg")} cx=".5" cy=".34" r=".85"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient>
        <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F6E3B8" /><stop offset=".5" stopColor="#D9B36A" /><stop offset="1" stopColor="#8d6430" /></linearGradient>
        <radialGradient id="gp" cx=".36" cy=".32" r=".8"><stop offset="0" stopColor="#fffdf8" /><stop offset="1" stopColor="#cbb9a6" /></radialGradient>
        <radialGradient id="ga" cx=".4" cy=".3" r=".9"><stop offset="0" stopColor="#ffd98a" /><stop offset="1" stopColor="#b4620f" /></radialGradient>
      </defs>
      <rect x="-100" y="-124" width="200" height="252" fill={`url(#${own("bg")})`} />
      <g fill="none" stroke="#E8CB8F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{DRAW[k]}</g>
    </svg>
  );
}
