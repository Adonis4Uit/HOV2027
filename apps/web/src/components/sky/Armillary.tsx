"use client";
import { useEffect, useRef } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/**
 * An armillary sphere in CSS 3D: meridian rings, the tilted ecliptic with the twelve signs and a gold
 * Venus riding it. It turns by itself; drag (or swipe) to spin it. Still for reduced motion.
 */
export function Armillary({ className, venusLon = 0 }: { className?: string; venusLon?: number }) {
  const ball = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ball.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ry = 20, rx = -18, v = 0.12, drag: { x: number; y: number; ry: number; rx: number } | null = null, raf = 0;
    const draw = () => (el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`);
    const tick = () => {
      if (!drag && !reduce) ry += v;
      v += (0.12 - v) * 0.02;
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const host = el.parentElement!;
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, ry, rx };
      host.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      v = dx * 0.02;
      ry = drag.ry + dx * 0.4;
      rx = Math.max(-60, Math.min(40, drag.rx - (e.clientY - drag.y) * 0.3));
    };
    const up = () => (drag = null);
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
    };
  }, []);
  const ring = "absolute inset-0 rounded-full border";
  return (
    <div className={cn("relative aspect-square cursor-grab touch-none select-none [perspective:1100px] active:cursor-grabbing", className)} aria-hidden>
      <div ref={ball} className="absolute inset-[6%] [transform-style:preserve-3d]">
        {[0, 30, 60, 90, 120, 150].map((a) => <span key={a} className={cn(ring, "border-gold/30")} style={{ transform: `rotateY(${a}deg)` }} />)}
        <span className={cn(ring, "border-gold/40")} style={{ transform: "rotateX(90deg)" }} />
        {/* The ecliptic, tilted 23.4°, with the signs and Venus. */}
        <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: "rotateX(90deg) rotateY(23.4deg)" }}>
          <span className={cn(ring, "border-2 border-gold shadow-[0_0_30px_rgba(201,164,106,.45)]")} />
          {SIGNS.map((s, i) => {
            const a = ((i * 30 + 15) * Math.PI) / 180;
            return (
              <span key={s} className="absolute flex h-6 w-6 items-center justify-center rounded-full bg-[#0C0B0D]/70 text-gold" style={{ left: `${(50 + 50 * Math.cos(a)).toFixed(3)}%`, top: `${(50 - 50 * Math.sin(a)).toFixed(3)}%`, transform: "translate(-50%,-50%) rotateX(-90deg)" }}>
                <Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5" />
              </span>
            );
          })}
          <span className="absolute h-5 w-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFF3D1,#C9A46A_55%,#6E2340)] shadow-[0_0_24px_rgba(255,220,150,.9)]" style={{ left: `${(50 + 50 * Math.cos((venusLon * Math.PI) / 180)).toFixed(3)}%`, top: `${(50 - 50 * Math.sin((venusLon * Math.PI) / 180)).toFixed(3)}%`, transform: "translate(-50%,-50%) rotateX(-90deg)" }} />
        </div>
        {/* Earth at the centre. */}
        <span className="absolute top-1/2 left-1/2 -mt-[9%] -ml-[9%] h-[18%] w-[18%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#9DC1D8,#2E4E6B_60%,#0C0B0D)] shadow-[0_0_40px_rgba(110,35,64,.5)]" />
      </div>
    </div>
  );
}
