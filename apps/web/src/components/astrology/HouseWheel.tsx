import type { Sign } from "@hov/astro/zodiac";
import { Link } from "@/i18n/navigation";
import { HOUSES, signOfHouse, visitors } from "@/lib/houses";
import { GLYPH } from "@/lib/planets";

const ZG: Record<Sign, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const C = 200, RO = 190, RI = 96;
const pt = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return [C + r * Math.cos(a), C - r * Math.sin(a)] as const; };

/** The wheel of the twelve houses (house 1 at the left, counter-clockwise); with a sign, each house shows its sign and the planets passing now. */
export function HouseWheel({ sign, active, label, q }: { sign: Sign | null; active?: number; label: (n: number) => string; q: string }) {
  return (
    <svg viewBox="0 0 400 400" className="h-auto w-full max-w-[520px]" role="img" aria-label={label(1)}>
      <circle cx={C} cy={C} r={RO + 4} fill="none" stroke="#C6A15B" strokeOpacity=".35" strokeDasharray="1 5" />
      {HOUSES.map((n) => {
        const a0 = 180 + (n - 1) * 30, a1 = a0 + 30, mid = a0 + 15;
        const [x0, y0] = pt(RO, a0), [x1, y1] = pt(RO, a1), [x2, y2] = pt(RI, a1), [x3, y3] = pt(RI, a0);
        const d = `M${x0},${y0} A${RO},${RO} 0 0 0 ${x1},${y1} L${x2},${y2} A${RI},${RI} 0 0 1 ${x3},${y3} Z`;
        const s = sign ? signOfHouse(sign, n) : null;
        const v = s ? visitors(s) : [];
        const [nx, ny] = pt(RI + 22, mid), [sx, sy] = pt(RO - 24, mid), [px, py] = pt((RO + RI) / 2 + 4, mid);
        const on = active === n;
        return (
          <Link key={n} href={`/astrology/houses/${n}${q}`} aria-label={label(n)} className="group">
            <path d={d} className={on ? "fill-[#C6A15B]/30" : "fill-[#0F0C16] transition-colors group-hover:fill-[#C6A15B]/15"} stroke="#C6A15B" strokeOpacity=".5" />
            <text x={nx} y={ny} dy="0.35em" textAnchor="middle" fontSize="13" className="fill-[#F3ECE0] font-mono">{n}</text>
            {s && <text x={sx} y={sy} dy="0.35em" textAnchor="middle" fontSize="15" fill="#C6A15B">{ZG[s]}{"\uFE0E"}</text>}
            {v.length > 0 && <text x={px} y={py} dy="0.35em" textAnchor="middle" fontSize={v.length > 2 ? 10 : 13} className="fill-[#F3ECE0]">{v.map((x) => GLYPH[x.slug]).join("")}</text>}
          </Link>
        );
      })}
      <circle cx={C} cy={C} r={RI - 8} fill="#07060A" stroke="#C6A15B" strokeOpacity=".3" />
      <text x={C} y={C} dy="0.35em" textAnchor="middle" fontSize="34" fill="#C6A15B">{sign ? `${ZG[sign]}\uFE0E` : "✦"}</text>
      <line x1={C - RO - 6} y1={C} x2={C - RI} y2={C} stroke="#C6A15B" strokeWidth="1.4" />
      <text x={C - RO + 2} y={C - 6} fontSize="8" fill="#C6A15B" className="tracking-widest">ASC</text>
    </svg>
  );
}
