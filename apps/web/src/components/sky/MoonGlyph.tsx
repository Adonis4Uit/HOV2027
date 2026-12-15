/** A small Moon at its phase (angle 0 new → 180 full), the lit part drawn with the terminator ellipse. */
export function MoonGlyph({ angle, className }: { angle: number; className?: string }) {
  const k = Math.cos((angle * Math.PI) / 180);
  const waxing = angle < 180;
  const rx = +(Math.abs(k) * 40).toFixed(2);
  const d = `M 50 10 A 40 40 0 0 ${waxing ? 1 : 0} 50 90 A ${rx} 40 0 0 ${(k > 0) === waxing ? 0 : 1} 50 10 Z`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r="40" fill="currentColor" opacity="0.12" />
      <path d={d} fill="#E9D3A0" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="#C9A46A" strokeOpacity="0.45" strokeWidth="2" />
    </svg>
  );
}
