"use client";
import type { AnyBody } from "@hov/astro/cycles";
import { SIGNS } from "@hov/astro/zodiac";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";

/** Colour and symbol of each planet, for small discs. */
export const DISC: Record<AnyBody, [string, string]> = { Sun: ["#E8B547", "☉"], Moon: ["#D9D7E4", "☽"], Mercury: ["#9FB7A8", "☿"], Venus: ["#E7A6B4", "♀"], Mars: ["#D0603F", "♂"], Jupiter: ["#D9B98A", "♃"], Saturn: ["#C9BE94", "♄"], Uranus: ["#8FC1C9", "♅"], Neptune: ["#8A9FD6", "♆"], Pluto: ["#B08A9C", "♇"] };
export const PlanetDot = ({ body, className }: { body: AnyBody; className?: string }) => <span aria-hidden="true" className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full text-[21px] leading-none text-[#1c1016] [font-family:'Segoe_UI_Symbol','Apple_Symbols','Noto_Sans_Symbols2','Noto_Sans_Symbols',serif]", className)} style={{ background: `radial-gradient(circle at 34% 30%, #fff8 0, ${DISC[body][0]} 45%, color-mix(in srgb, ${DISC[body][0]} 62%, #1c1016) 100%)` }}>{DISC[body][1]}{"︎"}</span>;

const pt = (a: number, r: number) => { const t = (a * Math.PI) / 180; return [Math.round(Math.cos(t) * r * 100) / 100, Math.round(-Math.sin(t) * r * 100) / 100] as const; };
const slice = (a: number, r0: number, r1: number, w = 30) => { const [ax, ay] = pt(a, r1), [bx, by] = pt(a + w, r1), [cx, cy] = pt(a + w, r0), [dx, dy] = pt(a, r0); return `M${ax} ${ay}A${r1} ${r1} 0 0 0 ${bx} ${by}L${cx} ${cy}A${r0} ${r0} 0 0 1 ${dx} ${dy}Z`; };

/** The wheel of the twelve houses, whole signs, the first on the left. For dark backgrounds. */
export function HousesRing({ first, bodies, on, lit = [], pick, label, name, className }: { first: number; bodies: { body: AnyBody; lon: number }[]; /** The house in evidence. */ on?: number; /** Houses with a soft light. */ lit?: number[]; pick?: (n: number) => void; label: string; name: (n: number) => string; className?: string }) {
  // Planets that stand close to each other take different distances from the centre.
  const placed: { body: AnyBody; a: number; r: number }[] = [];
  for (const x of [...bodies].sort((a, b) => a.lon - b.lon)) { const a = 180 + x.lon - first * 30; let r = 69; for (const R of [69, 54, 40]) { r = R; if (!placed.some((p) => p.r === R && Math.abs(((p.a - a + 540) % 360) - 180) < 660 / R)) break; } placed.push({ body: x.body, a, r }); }
  return (
    <div className={cn("relative mx-auto w-full max-w-[400px] lg:max-w-[440px]", className)}>
      <svg viewBox="-104 -104 208 208" className="block w-full" role="group" aria-label={label}>
        {Array.from({ length: 12 }, (_, i) => { const n = i + 1, a = 180 + i * 30, act = on === n; return (
          <g key={n} {...(pick ? { role: "button", tabIndex: 0, "aria-pressed": act, onClick: () => pick(n), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(n); } } } : {})} aria-label={name(n)} className={cn("outline-none", pick && "cursor-pointer [&:focus-visible>path]:stroke-[#F6E3B8]")}>
            <path d={slice(a, 24, 82)} fill={act ? "#C9A46A" : lit.includes(n) ? "#E8CB8F" : "#fff"} fillOpacity={act ? 0.42 : lit.includes(n) ? 0.13 : 0.02} stroke="#E8CB8F" strokeOpacity=".35" strokeWidth=".6" className="transition-[fill-opacity] duration-300 motion-reduce:transition-none" />
            {(() => { const [x, y] = pt(a + 15, 31); return <text x={x} y={y} fill="#F3E9DD" fillOpacity={act ? 1 : 0.7} fontSize="7.4" textAnchor="middle" dominantBaseline="central">{n}</text>; })()}
          </g>); })}
        <circle r="101" fill="none" stroke="#E8CB8F" strokeOpacity=".5" strokeWidth=".7" />
        <path d="M-104 0H-82" stroke="#E8CB8F" strokeWidth="1.4" />
        {placed.map((p) => { const [x, y] = pt(p.a, p.r), [tx, ty] = pt(p.a, 82), [ux, uy] = pt(p.a, 78); return <g key={p.body} pointerEvents="none"><path d={`M${tx} ${ty}L${ux} ${uy}`} stroke={DISC[p.body][0]} strokeWidth="1.1" /><circle cx={x} cy={y} r="6.6" fill={DISC[p.body][0]} /><text x={x} y={y + 0.3} fill="#1c1016" fontSize="8.6" textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "'HOV Signs','Segoe UI Symbol','Apple Symbols','Noto Sans Symbols2','Noto Sans Symbols',serif" }}>{DISC[p.body][1]}{"︎"}</text></g>; })}
      </svg>
      {SIGNS.map((s, i) => { const [x, y] = pt(180 + (i - first) * 30 + 15, 91.5); return <span key={s} className="pointer-events-none absolute grid h-[8%] w-[8%] -translate-x-1/2 -translate-y-1/2 place-items-center text-[#D9B36A]" style={{ left: `${50 + (x / 208) * 100}%`, top: `${50 + (y / 208) * 100}%` }}><SignGlyph sign={s} variant="line" className="h-[86%] w-[86%]" /></span>; })}
    </div>
  );
}
