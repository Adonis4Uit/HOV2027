"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";

const at = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [50 + r * Math.cos(a), 50 - r * Math.sin(a)] as const; };
const GLYPH: Record<string, string> = { Sun: "☉", Moon: "☽", Venus: "♀", Mars: "♂" };
export type Dot = { body: string; sign: Sign; degree: number };

/** The sky of the birth, with the horizon as a real line: the Ascendant on the left, the Midheaven above, the planets where they were. */
export function Horizon({ rising, mc, dots, label, className }: { rising: { sign: Sign; degree: number }; mc: { sign: Sign; degree: number } | null; dots: Dot[]; label: string; className?: string }) {
  const lon = (p: { sign: Sign; degree: number }) => SIGNS.indexOf(p.sign) * 30 + p.degree, asc = lon(rising), ang = (l: number) => 180 + l - asc;
  // Two planets close together are drawn at two heights.
  const placed = [...dots].sort((a, b) => lon(a) - lon(b)).map((d, i, all) => { const prev = all[i - 1]; return { ...d, a: ang(lon(d)), low: !!prev && lon(d) - lon(prev) < 13 && i % 2 === 1 }; });
  const [mx, my] = mc ? at(ang(lon(mc)), 36.5) : [0, 0];
  return (
    <div role="img" aria-label={label} className={cn("relative aspect-square w-full", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs><linearGradient id="hz-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7A1E4E" stopOpacity=".55" /><stop offset="1" stopColor="#C9A46A" stopOpacity=".28" /></linearGradient></defs>
        <path d="M13.5 50a36.5 36.5 0 0 1 73 0Z" fill="url(#hz-sky)" />
        <path d="M13.5 50a36.5 36.5 0 0 0 73 0Z" fill="#0b060a" fillOpacity=".55" />
        <circle cx="50" cy="50" r="48.5" fill="none" stroke="#C9A46A" strokeOpacity=".55" strokeWidth=".3" />
        <circle cx="50" cy="50" r="36.5" fill="none" stroke="#C9A46A" strokeOpacity=".55" strokeWidth=".3" />
        {SIGNS.map((s, i) => { const [x1, y1] = at(ang(i * 30), 36.5), [x2, y2] = at(ang(i * 30), 48.5); return <line key={s} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#C9A46A" strokeOpacity=".4" strokeWidth=".3" />; })}
        <line x1="1.5" y1="50" x2="98.5" y2="50" stroke="#E8CB8F" strokeWidth=".55" />
        <path d="M4.6 47.6 1.4 50l3.2 2.4" fill="none" stroke="#E8CB8F" strokeWidth=".7" strokeLinecap="round" strokeLinejoin="round" />
        {mc && <><line x1="50" y1="50" x2={mx} y2={my} stroke="#E8CB8F" strokeWidth=".45" strokeDasharray="1.4 1.2" /><circle cx={mx} cy={my} r="1.3" fill="#E8CB8F" /></>}
        {placed.map((d) => { const [x, y] = at(d.a, d.low ? 19 : 28), v = d.body === "Venus"; return <g key={d.body}><circle cx={x} cy={y} r={v ? 4.6 : 3.4} fill={v ? "#C9A46A" : "#160d14"} stroke="#C9A46A" strokeWidth=".35" /><text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={v ? 5.6 : 4.4} fill={v ? "#1A0A14" : "#F3E9DD"} style={{ fontFamily: "'HOV Signs','Segoe UI Symbol','Noto Sans Symbols 2',serif", fontVariantEmoji: "text" } as React.CSSProperties}>{GLYPH[d.body]}</text></g>; })}
      </svg>
      {SIGNS.map((s, i) => { const [x, y] = at(ang(i * 30 + 15), 42.5), hit = s === rising.sign || s === mc?.sign; return <span key={s} aria-hidden className={cn("absolute h-[6.4%] w-[6.4%] -translate-x-1/2 -translate-y-1/2", hit ? "text-[#E8CB8F]" : "text-[#F3E9DD]/55")} style={{ left: `${x}%`, top: `${y}%` }}><SignGlyph sign={s} variant="line" className="block h-full w-full" /></span>; })}
    </div>
  );
}
