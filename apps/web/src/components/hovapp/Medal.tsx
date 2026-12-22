"use client";
// 3D idea 42 (approved 22/12): the badges of the app as gold medals. Real thickness (stacked rims), it turns with the finger, shines
// when it is yours, and a new one arrives spinning. No WebGL: it is light enough for every phone.
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

export function Medal({ icon, won, back, size = 176, celebrate, label }: { icon: IconName; won: boolean; /** Text on the reverse. */ back: string; size?: number; celebrate?: boolean; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const coin = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLSpanElement>(null);
  const [spark, setSpark] = useState(!!celebrate);
  useEffect(() => {
    const el = box.current, c = coin.current;
    if (!el || !c) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ry = celebrate && !reduce ? -1440 : 0, rx = -8, v = 0, hold = false, x0 = 0, raf = 0, last = 0, vis = true;
    const put = () => {
      c.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (shine.current) shine.current.style.transform = `translateX(${Math.sin((ry * Math.PI) / 180) * 120}%) rotate(18deg)`;
    };
    const loop = (now: number) => {
      raf = vis ? requestAnimationFrame(loop) : 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      if (hold) return;
      if (ry < -360) ry += (0 - ry) * Math.min(1, dt * 1.8); // the arrival
      else { v += ((reduce ? 0 : 26) - v) * Math.min(1, dt * 1.2); ry += v * dt; }
      put();
    };
    put();
    if (!reduce) raf = requestAnimationFrame(loop);
    const down = (e: PointerEvent) => { hold = true; x0 = e.clientX; };
    const move = (e: PointerEvent) => { if (!hold) return; const d = e.clientX - x0; x0 = e.clientX; ry += d * 1.1; v = d * 42; put(); };
    const up = () => { if (hold && reduce) { ry = Math.round(ry / 180) * 180; put(); } hold = false; };
    el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    const io = new IntersectionObserver(([e]) => { vis = !!e?.isIntersecting; if (vis && !raf && !reduce) { last = 0; raf = requestAnimationFrame(loop); } });
    io.observe(el);
    const id = window.setTimeout(() => setSpark(false), 3200);
    return () => { vis = false; cancelAnimationFrame(raf); io.disconnect(); window.clearTimeout(id); el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  }, [celebrate, icon]);
  const face = won ? "radial-gradient(circle at 32% 26%, #FFF4CF, #E8C67C 34%, #B8873F 72%, #8C6228)" : "radial-gradient(circle at 32% 26%, #6E6B72, #46434A 45%, #2A282D)";
  const rim = won ? "#A5772F" : "#38353B";
  const side = (z: number, flip: boolean, child: React.ReactNode) => (
    <span className="absolute inset-0 grid place-items-center overflow-hidden rounded-full [backface-visibility:hidden]" style={{ transform: `${flip ? "rotateY(180deg) " : ""}translateZ(${z}px)`, background: face, color: won ? "#5B3B10" : "#8E8A92", boxShadow: won ? "inset 0 0 0 3px #F6DD9C, inset 0 0 0 9px #B98A41, inset 0 0 0 10px #F1D48E" : "inset 0 0 0 3px #77747B, inset 0 0 0 9px #3F3C42" }}>
      <span aria-hidden className="absolute inset-[13px] rounded-full border-2 border-dotted opacity-50" />
      {child}
    </span>
  );
  return (
    <div ref={box} role="img" aria-label={label} className="relative mx-auto touch-pan-y cursor-grab select-none [perspective:900px] active:cursor-grabbing" style={{ width: size, height: size }}>
      {won && <span aria-hidden className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(233,200,124,.35),transparent_66%)] blur-md" />}
      <div ref={coin} className="absolute inset-0 [transform-style:preserve-3d]">
        {Array.from({ length: 9 }, (_, i) => <span key={i} aria-hidden className="absolute inset-0 rounded-full" style={{ transform: `translateZ(${i * 1.5 - 6}px)`, background: rim }} />)}
        {side(7, false, <><Icon name={icon} className="h-[42%] w-[42%] drop-shadow-[0_1px_0_rgba(255,246,214,.7)]" />{won && <span ref={shine} aria-hidden className="absolute -inset-y-6 left-1/3 w-1/4 bg-white/45 blur-md" />}</>)}
        {side(7, true, <span className="px-8 text-center font-display text-[15px] leading-tight">{back}</span>)}
      </div>
      {spark && <span aria-hidden className="motion-reduce:hidden">{Array.from({ length: 14 }, (_, i) => <span key={i} className="absolute top-1/2 left-1/2 text-[#F3D58C]" style={{ animation: "hov-medal-spark 1.6s cubic-bezier(.1,.7,.3,1) both", animationDelay: `${0.7 + (i % 5) * 0.09}s`, ["--sx" as string]: `${Math.cos((i / 14) * 6.283) * size * 0.8}px`, ["--sy" as string]: `${Math.sin((i / 14) * 6.283) * size * 0.8}px` }}>✦</span>)}</span>}
      <span className={cn("sr-only")}>{back}</span>
    </div>
  );
}
