/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/cn";
import { garmentOf, maskOf } from "@/lib/garments";
import { isDark, type Piece } from "@/lib/look-machine";
import { swatchStyle } from "@/lib/venus-traits";

/** A garment drawn by us and filled with the real fabric of the sign; a piece of the wardrobe shows its own photo. */
export function Garment({ p, className }: { p: Piece; className?: string }) {
  if (p.thumb) return <img src={p.thumb} alt="" draggable={false} className={cn("rounded-[14%] object-cover", className)} />;
  const d = garmentOf(p.type, p.kind), m = maskOf(d);
  return <span aria-hidden className={cn("relative block", className)}><span className="absolute inset-0" style={{ ...swatchStyle(p.ink), maskImage: m, WebkitMaskImage: m, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }} /><svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d.b} stroke="rgba(20,10,16,.32)" strokeWidth=".7" /><path d={d.l} stroke={isDark(p.ink.hex) ? "rgba(255,255,255,.6)" : "rgba(20,10,16,.5)"} strokeWidth="1.2" /></svg></span>;
}
