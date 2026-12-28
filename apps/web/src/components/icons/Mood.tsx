/** Five moods drawn with one line (N100): instead of the coloured emojis, which every phone shows in its own way. 1 = a heavy day … 5 = a radiant one. */
const MOUTH = ["", "M8 16.500c1.100-1.900 2.500-2.800 4-2.800s2.900.900 4 2.800", "M8.500 16c1-.900 2.200-1.300 3.500-1.300s2.500.400 3.500 1.300", "M8.500 15.300h7", "M8.200 14.200c1 1.500 2.300 2.200 3.800 2.200s2.800-.700 3.800-2.200", "M7.600 13.400c.700 2.500 2.300 3.800 4.400 3.800s3.700-1.300 4.400-3.800z"];
export function Mood({ n, className = "h-6 w-6", label }: { n: number; className?: string; label?: string }) {
  const k = Math.min(5, Math.max(1, Math.round(n)));
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <circle cx="12" cy="12" r="9.250" />
      {k === 5 ? <path d="M7.500 10.300c.500-1.100 2-1.100 2.500 0M14 10.300c.500-1.100 2-1.100 2.500 0" /> : k === 1 ? <path d="M7.600 9.200c.700.900 1.800.900 2.500 0M13.900 9.200c.700.900 1.800.900 2.500 0" /> : <path d="M8.900 9.300v.700M15.100 9.300v.700" strokeWidth="1.900" />}
      <path d={MOUTH[k]} fill={k === 5 ? "currentColor" : "none"} fillOpacity={k === 5 ? 0.35 : undefined} />
    </svg>
  );
}
