"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

const R = 300;
const C = 320;
const rad = (d: number) => (d * Math.PI) / 180;
/** Aries rises on the left; signs run counter-clockwise, as on a natal chart. */
const pt = (lon: number, r: number) => {
  const a = rad(180 + lon);
  return [Math.round((C + r * Math.cos(a)) * 1000) / 1000, Math.round((C - r * Math.sin(a)) * 1000) / 1000] as const;
};

/**
 * Hairline ecliptic wheel. The Venus marker is drawn at 0° and rotated into place,
 * so changing `venusLongitude` sweeps it around the zodiac with a CSS transition.
 */
export function EclipticWheel({
  venusLongitude,
  activeSign,
  labels,
  className,
}: {
  venusLongitude: number;
  activeSign?: Sign | null;
  labels: Record<Sign, string>;
  className?: string;
}) {
  const [vx, vy] = pt(0, R - 70);
  const [lx, ly] = pt(0, R - 20);
  return (
    <svg viewBox="0 0 640 640" className={className} role="img" aria-label="Ecliptic wheel with Venus">
      <g className="hov-drift" style={{ transformOrigin: "320px 320px" }}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="currentColor" strokeOpacity=".5" />
        <circle cx={C} cy={C} r={R - 40} fill="none" stroke="currentColor" strokeOpacity=".35" />
        {SIGNS.map((s, i) => {
          if (s !== activeSign) return null;
          const a0 = i * 30, a1 = a0 + 30;
          const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, R - 40), [x3, y3] = pt(a0, R - 40);
          return (
            <path
              key={s}
              d={`M${x0} ${y0} A${R} ${R} 0 0 0 ${x1} ${y1} L${x2} ${y2} A${R - 40} ${R - 40} 0 0 1 ${x3} ${y3}Z`}
              fill="var(--color-gold)"
              fillOpacity=".22"
              className="hov-fade"
            />
          );
        })}
        {Array.from({ length: 72 }, (_, i) => {
          const lon = i * 5;
          const major = lon % 30 === 0;
          const [x1, y1] = pt(lon, R);
          const [x2, y2] = pt(lon, major ? R - 40 : R - 8);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={major ? 0.6 : 0.3} />;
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
              fill={s === activeSign ? "var(--color-gold)" : "currentColor"}
              fillOpacity={s === activeSign ? 1 : 0.75}
              style={{ font: "500 9px var(--font-sans)", letterSpacing: "0.22em", textTransform: "uppercase" }}
            >
              {labels[s].slice(0, 3)}
            </text>
          );
        })}
      </g>
      <circle cx={C} cy={C} r={R - 120} fill="none" stroke="currentColor" strokeOpacity=".2" strokeDasharray="1 6" />
      <g
        style={{
          transform: `rotate(${-venusLongitude}deg)`,
          transformOrigin: "320px 320px",
          transition: "transform 2.2s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <line x1={C} y1={C} x2={lx} y2={ly} stroke="var(--color-gold)" />
        <circle cx={vx} cy={vy} r="7" fill="var(--color-gold)" />
        <circle cx={vx} cy={vy} r="16" fill="none" stroke="var(--color-gold)" className="hov-pulse" />
      </g>
      <circle cx={C} cy={C} r="2.5" fill="currentColor" />
    </svg>
  );
}
