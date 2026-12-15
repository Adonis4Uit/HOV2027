import { cn } from "@/lib/cn";

const PLANETS = [
  { name: "Mercury", r: 26, d: 11, size: 1.6, color: "#B8B2A6" },
  { name: "Venus", r: 40, d: 18, size: 3.2, color: "#C9A46A", glow: true },
  { name: "Earth", r: 55, d: 29, size: 2.4, color: "#9DB0C3" },
  { name: "Mars", r: 70, d: 46, size: 2, color: "#B4472E" },
  { name: "Jupiter", r: 88, d: 90, size: 4.2, color: "#D8C3A0" },
  { name: "Saturn", r: 104, d: 140, size: 3.6, color: "#A8834F", ring: true },
];

/**
 * A small tilted solar system: the planets circle the Sun at their own pace, Venus in gold.
 * Decorative (aria-hidden), CSS-animated, frozen when the visitor prefers reduced motion.
 */
export function Orbits({ className, label = false }: { className?: string; label?: boolean }) {
  return (
    <svg viewBox="-120 -60 240 120" aria-hidden className={cn("overflow-visible", className)}>
      <defs>
        <radialGradient id="hov-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4D6" />
          <stop offset="45%" stopColor="#E7C27A" />
          <stop offset="100%" stopColor="#E7C27A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hov-venus-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F3D9A4" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#C9A46A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="scale(1 0.46)">
        {PLANETS.map((p) => (
          <circle key={p.name} r={p.r} fill="none" stroke="currentColor" strokeOpacity={p.glow ? 0.45 : 0.18} strokeWidth={p.glow ? 0.5 : 0.35} strokeDasharray={p.glow ? undefined : "1 2"} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <circle r="16" fill="url(#hov-sun)" className="hov-twinkle" style={{ ["--o" as string]: 1 }} />
      <circle r="5" fill="#F7E3B0" />
      {PLANETS.map((p, i) => (
        <g key={p.name} transform="scale(1 0.46)">
          <g className="hov-orbit-g" style={{ animationDuration: `${p.d}s`, animationDelay: `-${i * 7}s` }}>
            <g transform={`translate(${p.r} 0) scale(1 2.17)`}>
              {p.glow && <circle r={p.size * 3.4} fill="url(#hov-venus-glow)" />}
              {p.ring && <ellipse rx={p.size * 2} ry={p.size * 0.6} fill="none" stroke={p.color} strokeWidth="0.5" />}
              <circle r={p.size} fill={p.color} />
              {label && p.glow && (
                <text x={p.size + 3} y="1.5" fontSize="4.5" fill={p.color} fontFamily="var(--font-mono)" letterSpacing="0.6">
                  ♀
                </text>
              )}
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}
