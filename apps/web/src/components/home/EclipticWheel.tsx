import { SIGNS, type Sign } from "@hov/astro";

const R = 300;
const C = 320;
const rad = (d: number) => (d * Math.PI) / 180;
/** Aries rises on the left; signs run counter-clockwise, as on a natal chart. */
const pt = (lon: number, r: number) => {
  const a = rad(180 + lon);
  return [C + r * Math.cos(a), C - r * Math.sin(a)] as const;
};

/**
 * Hairline ecliptic wheel with the live position of Venus.
 * Pure SVG, drawn on the server; the outer ring drifts slowly via CSS.
 */
export function EclipticWheel({
  venusLongitude,
  labels,
  className,
}: {
  venusLongitude: number;
  labels: Record<Sign, string>;
  className?: string;
}) {
  const [vx, vy] = pt(venusLongitude, R - 70);
  const [lx, ly] = pt(venusLongitude, R - 20);
  return (
    <svg viewBox="0 0 640 640" className={className} role="img" aria-label="Ecliptic wheel with Venus">
      <g className="hov-drift" style={{ transformOrigin: "320px 320px" }}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="1" />
        <circle cx={C} cy={C} r={R - 40} fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1" />
        {Array.from({ length: 72 }, (_, i) => {
          const lon = i * 5;
          const major = lon % 30 === 0;
          const [x1, y1] = pt(lon, R);
          const [x2, y2] = pt(lon, major ? R - 40 : R - 8);
          return (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={major ? 0.6 : 0.3} strokeWidth="1" />
          );
        })}
        {SIGNS.map((s, i) => {
          const [x, y] = pt(i * 30 + 15, R - 20);
          return (
            <text
              key={s}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="currentColor"
              fillOpacity=".75"
              style={{ font: "500 9px var(--font-sans)", letterSpacing: "0.22em", textTransform: "uppercase" }}
            >
              {labels[s].slice(0, 3)}
            </text>
          );
        })}
      </g>
      <circle cx={C} cy={C} r={R - 120} fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="1" strokeDasharray="1 6" />
      <line x1={C} y1={C} x2={lx} y2={ly} stroke="var(--color-gold)" strokeWidth="1" />
      <circle cx={vx} cy={vy} r="7" fill="var(--color-gold)" />
      <circle cx={vx} cy={vy} r="16" fill="none" stroke="var(--color-gold)" strokeWidth="1" className="hov-pulse" />
      <circle cx={C} cy={C} r="2.5" fill="currentColor" />
    </svg>
  );
}
