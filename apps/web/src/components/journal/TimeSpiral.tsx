"use client";
// 3D idea 37: a century of clothes on a spiral staircase. The page's own scroll climbs it; the step in front is the one read.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type SpiralStep = { decade: string; title: string; text: string; look: string; colour: string };
const TURN = 46;

export function TimeSpiral({ steps, labels: t, className }: { steps: SpiralStep[]; labels: { title: string; lead: string; look: string; skip: string }; className?: string }) {
  const box = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setFlat(true); return; }
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const el = box.current; if (!el) return; const r = el.getBoundingClientRect(); const span = r.height - innerHeight; setP(Math.max(0, Math.min(1, -r.top / Math.max(1, span))) * (steps.length - 1)); }); };
    on();
    addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, [steps.length]);
  const head = <><h2 className="font-display text-[clamp(1.9rem,4vw,3.2rem)] leading-[0.98]">{t.title}</h2><p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">{t.lead}</p></>;
  const card = (s: SpiralStep) => (
    <>
      <span className="font-display text-5xl leading-none sm:text-6xl" style={{ color: s.colour }}>{s.decade}</span>
      <span className="mt-3 block font-display text-xl leading-tight sm:text-2xl">{s.title}</span>
      <span className="mt-2.5 block text-[14px] leading-relaxed text-white/75">{s.text}</span>
      <span className="mt-3 block border-t border-white/15 pt-3 text-[13px] leading-relaxed text-[#F3E2B8]"><span className="text-white/50">{t.look}</span> {s.look}</span>
    </>
  );
  if (flat) return <section className={cn("bg-[#0F0A14] px-6 py-16 text-[#EDE6DA]", className)}><div className="mx-auto max-w-[1200px]">{head}<ul className="mt-8 grid gap-4 md:grid-cols-2">{steps.map((s) => <li key={s.decade} className="rounded-2xl border border-white/10 p-6">{card(s)}</li>)}</ul></div></section>;
  return (
    <section ref={box} className={cn("relative bg-[#0F0A14] text-[#EDE6DA]", className)} style={{ height: `${100 + steps.length * 42}svh` }} aria-label={t.title}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div aria-hidden className="absolute inset-0 transition-[background] duration-500" style={{ background: `radial-gradient(60% 50% at 50% 60%, ${steps[Math.round(p)]!.colour}2b, transparent 70%)` }} />
        <div className="relative z-10 mx-auto max-w-[1200px] hov-x pt-[calc(var(--hov-header-h,88px)+1.25rem)]">{head}</div>
        <div className="absolute inset-0 top-[16%] [perspective:1100px]">
          {/* The central column */}
          <span aria-hidden className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-[linear-gradient(90deg,#3a2812,#c6a15b_45%,#3a2812)] opacity-40 [mask-image:linear-gradient(transparent,#000_30%,#000_70%,transparent)]" />
          <ol className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]">
            {steps.map((s, i) => {
              // Round the column: the step in front is close and flat, the others go behind it, up and down.
              const d = i - p, a = (d * TURN * Math.PI) / 180, far = Math.abs(d);
              return (
                <li key={s.decade} aria-hidden={far > 0.6 || undefined} className="absolute w-[min(80vw,420px)] rounded-2xl border border-white/12 bg-[#1B1220] p-6 shadow-2xl [transform-style:preserve-3d]" style={{ transform: `translate(-50%, -50%) translate3d(calc(${Math.sin(a).toFixed(3)} * min(46vw, 460px)), ${(d * 265).toFixed(1)}px, ${((Math.cos(a) - 1) * 420 - far * 60).toFixed(1)}px) rotateY(${(d * 26).toFixed(1)}deg)`, opacity: far > 2.6 ? 0 : d < 0 ? Math.max(0, Math.min(1, 1.6 + d * 1.6)) : 1, filter: far < 0.15 ? undefined : `brightness(${(1 - Math.min(0.72, far * 0.5)).toFixed(2)})`, zIndex: 100 - Math.round(far * 10), visibility: far > 2.7 ? "hidden" : "visible" }}>{card(s)}<span aria-hidden className="pointer-events-none absolute top-full left-1/2 h-28 w-[112%] -translate-x-1/2 origin-top [transform:rotateX(76deg)] [clip-path:polygon(6%_0,94%_0,100%_100%,0_100%)]" style={{ background: `linear-gradient(${s.colour}, #5b3a1c 55%, #24140a)`, opacity: 0.85 }} /></li>
              );
            })}
          </ol>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 bg-gradient-to-t from-[#0F0A14] from-55% to-transparent pt-20 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8">
          <div aria-hidden className="flex gap-1.5">{steps.map((s, i) => <span key={s.decade} className="h-1 w-5 rounded-full transition-colors" style={{ background: i <= Math.round(p) ? s.colour : "rgba(255,255,255,.16)" }} />)}</div>
          <button type="button" onClick={() => { const el = box.current; if (el) window.scrollTo({ top: el.offsetTop + el.offsetHeight - 60, behavior: "smooth" }); }} className="min-h-11 px-4 text-[14px] text-white/75 underline-offset-4 hover:text-white hover:underline">{t.skip}</button>
        </div>
      </div>
    </section>
  );
}
