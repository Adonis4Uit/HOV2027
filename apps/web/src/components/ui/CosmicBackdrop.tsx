import { SIGNS } from "@hov/astro/zodiac";
import { iconPaths, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

// Deterministic star field (same on server and client, no hydration noise).
const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const f = (n: number) => Math.round(n * 1000) / 1000;
  return { x: f(r(1) * 100), y: f(r(2) * 100), s: f(0.6 + r(3) * 1.8), d: f(r(4) * 6), o: f(0.25 + r(5) * 0.6) };
});


/**
 * The house night sky behind dark headers: plum and gold glows, twinkling stars and a slow zodiac
 * wheel with degree ticks. Pure SVG and CSS, so it costs nothing to hydrate and respects reduced motion.
 */
export function CosmicBackdrop({ className, wheel = "right", tone = "plum" }: { className?: string; wheel?: "right" | "center" | "left" | "none"; tone?: "plum" | "gold" | "celeste" }) {
  const glow = tone === "gold" ? "rgba(201,164,106,0.28)" : tone === "celeste" ? "rgba(120,150,200,0.25)" : "rgba(110,35,64,0.55)";
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(min(110vw,900px) min(90vw,620px) at 85% 18%, ${glow}, transparent 70%), radial-gradient(min(90vw,700px) min(70vw,520px) at 10% 95%, rgba(201,164,106,0.16), transparent 70%), radial-gradient(min(140vw,1200px) min(80vw,640px) at 50% 115%, rgba(59,42,63,0.6), transparent 70%)` }} />
      <div className="absolute inset-0">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="hov-twinkle absolute rounded-full bg-[#F3E9D2]"
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o, animationDelay: `${s.d}s`, ["--o" as string]: s.o }}
          />
        ))}
      </div>
      {wheel !== "none" && (
        <div
          className={cn(
            "absolute aspect-square w-[min(110vw,980px)] opacity-[0.22]",
            wheel === "right" && "top-1/2 right-[-28%] -translate-y-1/2 md:right-[-12%]",
            wheel === "left" && "top-1/2 left-[-28%] -translate-y-1/2 md:left-[-12%]",
            wheel === "center" && "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
          )}
        >
          <svg viewBox="-110 -110 220 220" className="hov-spin-slow h-full w-full text-[#C9A46A]">
            <circle r="104" fill="none" stroke="currentColor" strokeWidth="0.25" />
            <circle r="92" fill="none" stroke="currentColor" strokeWidth="0.25" />
            <circle r="64" fill="none" stroke="currentColor" strokeWidth="0.2" strokeDasharray="0.6 2.4" />
            {Array.from({ length: 72 }, (_, k) => {
              const a = (k * 5 * Math.PI) / 180;
              const r1 = k % 6 === 0 ? 92 : 98;
              return <line key={k} x1={+(Math.cos(a) * r1).toFixed(3)} y1={+(Math.sin(a) * r1).toFixed(3)} x2={+(Math.cos(a) * 104).toFixed(3)} y2={+(Math.sin(a) * 104).toFixed(3)} stroke="currentColor" strokeWidth={k % 6 === 0 ? 0.35 : 0.2} />;
            })}
            {SIGNS.map((s, k) => {
              const a = ((k * 30 + 15) * Math.PI) / 180;
              const x = +(Math.cos(a) * 78).toFixed(3);
              const y = +(Math.sin(a) * 78).toFixed(3);
              return (
                <g key={s} transform={`translate(${x - 6} ${y - 6}) scale(0.5)`} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                  {iconPaths(ZODIAC_ICONS[s])}
                </g>
              );
            })}
          </svg>
        </div>
      )}
      <div className="hov-grain absolute inset-0 opacity-[0.06] mix-blend-overlay" />
    </div>
  );
}
