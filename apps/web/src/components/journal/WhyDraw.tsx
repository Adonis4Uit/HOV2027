import { cn } from "@/lib/cn";
import { DRAWINGS } from "@/lib/why-drawings";

/** A garment, a stitch or a fabric drawn with a few lines; the gold ones are what the text talks about. */
export function WhyDraw({ k, className, draw = false }: { k: string; className?: string; /** The lines draw themselves. */ draw?: boolean }) {
  const d = DRAWINGS[k];
  if (!d) return null;
  const ink = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinejoin: "round", strokeLinecap: "round" } as const, gold = { ...ink, stroke: "#9A6B2F", strokeWidth: 1.8 };
  const light = { fill: "#C9A46A", fillOpacity: 0.24 }, line = draw ? { pathLength: 1, className: "hov-why-line" } : {};
  const side = <>{d.half && <path d={d.half} {...ink} {...line} />}{d.ghalf && <path d={d.ghalf} {...gold} {...line} />}</>;
  const M = "matrix(-1 0 0 1 240 0)";
  return (
    <svg viewBox="0 0 240 300" aria-hidden className={cn("h-full w-full", className)}>
      {(d.fill || d.fhalf) && <g className={draw ? "hov-why-light" : undefined}>{d.fill && <path d={d.fill} {...light} />}{d.fhalf && <><path d={d.fhalf} {...light} /><path d={d.fhalf} {...light} transform={M} /></>}</g>}
      {d.solid && <path d={d.solid} fill="currentColor" className={draw ? "hov-why-light" : undefined} />}
      {d.full && <path d={d.full} {...ink} {...line} />}
      {side}
      {(d.half || d.ghalf) && <g transform={M}>{side}</g>}
      {d.dash && <path d={d.dash} {...ink} strokeDasharray="4 5" className={draw ? "hov-why-light" : undefined} />}
      {d.gold && <path d={d.gold} {...gold} {...line} />}
    </svg>
  );
}

/** The sheet of paper the drawings lie on: the same by day and by night. */
export const PAPER = "bg-[#F1E8DB] text-[#1A1512] ring-1 ring-[#C9A46A]/35";
