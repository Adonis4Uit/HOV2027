import { DEG, type AspectKind } from "@/lib/aspects";
import { COLOURS, GLYPH, type PlanetSlug } from "@/lib/planets";

/** The sky seen from above: two planets on the ring and the angle between them. Works on the server and in the browser. */
export function AspectDial({ a, b, kind, label, pics, className }: { a: PlanetSlug; b: PlanetSlug; kind: AspectKind; label: string; pics?: Partial<Record<PlanetSlug, string>>; className?: string }) {
  const deg = DEG[kind], R = 118, C = 160, near = kind === "conjunction";
  // The pair sits evenly around the top of the ring; a conjunction is drawn with the two discs touching.
  const at = (d: number): [number, number] => [C + R * Math.sin((d * Math.PI) / 180), C - R * Math.cos((d * Math.PI) / 180)];
  const half = near ? 13 : deg / 2, A = at(-half), B = at(half), arcR = 44;
  const arc = (d: number): [number, number] => [C + arcR * Math.sin((d * Math.PI) / 180), C - arcR * Math.cos((d * Math.PI) / 180)];
  const p = arc(-half), q = arc(half), id = `${a}${b}${kind}`;
  const disc = (s: PlanetSlug, [x, y]: [number, number], n: number) => (
    <g key={n}>
      <circle cx={x} cy={y} r="38" fill={COLOURS[s][0]} opacity=".18" />
      <clipPath id={`${id}${n}`}><circle cx={x} cy={y} r="26" /></clipPath>
      <circle cx={x} cy={y} r="26" fill={COLOURS[s][s === "saturn" ? 1 : 0]} />
      {pics?.[s] ? <image href={pics[s]} x={x - 26} y={y - 26} width="52" height="52" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}${n})`} /> : <text x={x} y={y} dy=".36em" textAnchor="middle" fontSize="26" fill="#120C18">{GLYPH[s]}</text>}
      <circle cx={x} cy={y} r="26" fill="none" stroke="#C9A46A" />
    </g>
  );
  return (
    <svg viewBox="0 0 320 320" role="img" aria-label={label} className={className}>
      <circle cx={C} cy={C} r={R} fill="none" stroke="#C9A46A" strokeOpacity=".45" />
      <circle cx={C} cy={C} r={R + 32} fill="none" stroke="#C9A46A" strokeOpacity=".18" />
      {Array.from({ length: 72 }, (_, i) => { const s = Math.sin((i * 5 * Math.PI) / 180), c = Math.cos((i * 5 * Math.PI) / 180), L = i % 6 ? 4 : 10; return <line key={i} x1={(C + (R + 32) * s).toFixed(2)} y1={(C - (R + 32) * c).toFixed(2)} x2={(C + (R + 32 - L) * s).toFixed(2)} y2={(C - (R + 32 - L) * c).toFixed(2)} stroke="#C9A46A" strokeOpacity={i % 6 ? 0.25 : 0.6} />; })}
      <path d={`M${A[0].toFixed(2)} ${A[1].toFixed(2)} L${C} ${C} L${B[0].toFixed(2)} ${B[1].toFixed(2)}`} fill="none" stroke="#C9A46A" strokeOpacity=".7" />
      {!near && <path d={`M${A[0].toFixed(2)} ${A[1].toFixed(2)} L${B[0].toFixed(2)} ${B[1].toFixed(2)}`} stroke="#E3C287" strokeWidth="2" strokeDasharray={toneDash(kind)} />}
      {!near && deg < 180 && <path d={`M${p[0].toFixed(2)} ${p[1].toFixed(2)} A${arcR} ${arcR} 0 0 1 ${q[0].toFixed(2)} ${q[1].toFixed(2)}`} fill="none" stroke="#E3C287" strokeWidth="1.5" />}
      <circle cx={C} cy={C} r="4" fill="#E3C287" />
      <text x={C} y={C + 34} textAnchor="middle" fontSize="26" fill="currentColor" className="font-display">{deg}°</text>
      {disc(a, A, 0)}{disc(b, B, 1)}
    </svg>
  );
}
const toneDash = (k: AspectKind) => (k === "square" || k === "opposition" ? "5 5" : undefined);
