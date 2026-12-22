import type { Sign } from "@hov/astro/zodiac";
import { POINTS, type Contact, type SynChart, type SynPoint } from "@/lib/synastry";

const GL: Record<SynPoint, string> = { sun: "☉", moon: "☽", mercury: "☿", venus: "♀", mars: "♂", ascendant: "↑" };
const ZG = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const C = 200;
const pt = (r: number, lon: number): [number, number] => { const a = ((180 - lon) * Math.PI) / 180; return [Math.round((C + r * Math.cos(a)) * 10) / 10, Math.round((C + r * Math.sin(a)) * 10) / 10]; };
/** Points that are too close are pushed apart, so their signs never overlap. */
function spread(list: { p: SynPoint; lon: number }[], min: number) {
  const s = [...list].sort((a, b) => a.lon - b.lon).map((x) => ({ ...x, at: x.lon }));
  for (let k = 0; k < 6; k++) for (let i = 0; i < s.length; i++) {
    const n = s[(i + 1) % s.length]!, c = s[i]!;
    if (n === c) continue;
    const gap = (n.at - c.at + 360) % 360;
    if (gap < min) { c.at -= (min - gap) / 2; n.at += (min - gap) / 2; }
  }
  return s;
}
const TONE: Record<string, string> = { blend: "#E3C27E", flow: "#7FC4A8", chance: "#8FB7D9", friction: "#D9776B", mirror: "#C79BD6" };

/** Two charts on one wheel: the first person inside, the second outside, the strongest contacts as coloured lines. */
export function PairWheel({ a, b, contacts, label, signs }: { a: SynChart; b: SynChart; contacts: Contact[]; label: string; signs: Record<Sign, string> }) {
  const of = (c: SynChart) => spread(POINTS.flatMap((p) => (c[p] ? [{ p, lon: c[p]!.longitude }] : [])), 13);
  const names = Object.values(signs);
  return (
    <svg viewBox="0 0 400 400" className="h-auto w-full" role="img" aria-label={label}>
      <circle cx={C} cy={C} r="196" fill="#0F0C16" />
      <circle cx={C} cy={C} r="194" fill="none" stroke="#C6A15B" strokeOpacity=".6" />
      <circle cx={C} cy={C} r="162" fill="none" stroke="#C6A15B" strokeOpacity=".45" />
      <circle cx={C} cy={C} r="124" fill="none" stroke="#C6A15B" strokeOpacity=".22" />
      <circle cx={C} cy={C} r="86" fill="#0B0910" stroke="#C6A15B" strokeOpacity=".35" />
      {ZG.map((g, i) => {
        const [x0, y0] = pt(162, i * 30), [x1, y1] = pt(194, i * 30), [x, y] = pt(178, i * 30 + 15);
        return <g key={g}><line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#C6A15B" strokeOpacity=".45" /><text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize="16" fill="#C6A15B">{g}{"\uFE0E"}<title>{names[i]}</title></text></g>;
      })}
      {contacts.slice(0, 7).map((c, i) => {
        const [x0, y0] = pt(86, a[c.a]!.longitude), [x1, y1] = pt(86, b[c.b]!.longitude);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={TONE[c.tone]} strokeWidth={i < 3 ? 2 : 1.1} strokeOpacity={i < 3 ? 0.95 : 0.55} strokeLinecap="round" />;
      })}
      {([[of(a), 105, "#F3ECE0"], [of(b), 143, "#E3C27E"]] as const).map(([l, r, col], k) => l.map((x) => {
        const [px, py] = pt(r, x.at), [tx, ty] = pt(k ? 160 : 88, x.lon);
        return <g key={`${k}${x.p}`}><circle cx={tx} cy={ty} r="1.8" fill={col} /><circle cx={px} cy={py} r="13" fill="#0F0C16" stroke={col} strokeOpacity=".5" /><text x={px} y={py} dy="0.36em" textAnchor="middle" fontSize="16" fill={col}>{GL[x.p]}{"\uFE0E"}</text></g>;
      }))}
    </svg>
  );
}
export { TONE as TONE_COLOUR };
