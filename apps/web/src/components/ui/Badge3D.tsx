import { cn } from "@/lib/cn";

const FACES = ["translateZ(6px)", "rotateY(90deg) translateZ(6px)", "rotateY(180deg) translateZ(6px)", "rotateY(-90deg) translateZ(6px)", "rotateX(90deg) translateZ(6px)", "rotateX(-90deg) translateZ(6px)"];
/** «3D» with a small cube that turns: says that behind a button there is a scene to move with the finger. */
export function Badge3D({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full border border-[#E3C27E]/70 bg-black/35 py-1 pr-2.5 pl-2 text-[13px] leading-none font-medium text-[#F6E2B2]", className)}>
      <span aria-hidden className="block h-3 w-3 [perspective:60px]"><span className="relative block h-3 w-3 animate-[hov-cube_7s_linear_infinite] [transform-style:preserve-3d] motion-reduce:animate-none">{FACES.map((f) => <i key={f} className="absolute inset-0 border border-[#F3D998] bg-[#E3C27E]/25" style={{ transform: f }} />)}</span></span>
      3D
    </span>
  );
}
