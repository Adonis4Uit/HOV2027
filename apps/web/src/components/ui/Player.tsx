"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { PlayMark } from "@/components/ui/PlayMark";
import { cn } from "@/lib/cn";

/** How fast: slow, normal, fast. Multiplies the pace of an animation. */
export const RATE = [0.45, 1, 2.4] as const;
export type Pace = 0 | 1 | 2;

type Opts = {
  /** Where the line is now, and how to move it. */
  at: number; set: (v: number) => void; min: number; max: number;
  /** Seconds from one end to the other at the normal pace. */
  secs?: number;
  /** The smallest move worth a new picture. */
  step?: number;
  loop?: boolean;
  /** It starts by itself, slowly, the first time it is seen (never for who asked for less motion). */
  auto?: boolean;
  /** Where it starts from when it goes by itself. */
  from?: number;
  /** The box on the page: out of sight it waits. */
  box?: RefObject<Element | null>;
  ready?: boolean;
};

/** Moves a line by itself: play, pause and three paces for every animation that can also be dragged. */
export function usePlayer(o: Opts) {
  const [on, setOn] = useState(false), [pace, setPace] = useState<Pace>(o.auto ? 0 : 1);
  const live = useRef(o), pos = useRef(o.at), seen = useRef(true), done = useRef(false);
  useEffect(() => { live.current = o; });
  const { box, auto, ready = true } = o;
  useEffect(() => {
    const el = box?.current;
    if (!el || !ready) return;
    const io = new IntersectionObserver(([e]) => {
      seen.current = !!e?.isIntersecting;
      if (!auto || done.current || !seen.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      done.current = true;
      if (live.current.from !== undefined) live.current.set(live.current.from);
      requestAnimationFrame(() => setOn(true));
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [box, auto, ready]);
  useEffect(() => {
    if (!on) return;
    pos.current = live.current.at;
    let raf = 0, last = 0, said = pos.current;
    const go = (now: number) => {
      const L = live.current, dt = last ? Math.min(80, now - last) : 0;
      last = now;
      if (seen.current) {
        pos.current += (dt / 1000) * ((L.max - L.min) / (L.secs ?? 30)) * RATE[pace];
        if (pos.current >= L.max) {
          if (L.loop === false) { L.set(L.max); setOn(false); return; }
          pos.current = L.min;
        }
        const v = L.step ? L.min + Math.round((pos.current - L.min) / L.step) * L.step : pos.current;
        if (v !== said) { said = v; L.set(v); }
      }
      raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [on, pace]);
  const stop = () => { done.current = true; setOn(false); };
  const toggle = () => { done.current = true; if (!on && live.current.at >= live.current.max) live.current.set(live.current.min); setOn(!on); };
  return { on, pace, setPace, stop, toggle };
}
export type PlayerState = Pick<ReturnType<typeof usePlayer>, "on" | "pace" | "setPace" | "toggle">;

/** The three paces, beside a play button that is already there. */
export function PaceButtons({ pace, setPace, dark = true, className }: { pace: Pace; setPace: (p: Pace) => void; dark?: boolean; className?: string }) {
  const t = useTranslations("Player");
  if (!useFeature("playLines")) return null;
  return (
    <div role="group" aria-label={t("speed")} className={cn("inline-flex rounded-full border p-1", dark ? "border-white/25" : "border-hairline", className)}>
      {(["slow", "normal", "fast"] as const).map((k, i) => (
        <button key={k} type="button" aria-pressed={pace === i} onClick={() => setPace(i as Pace)} className={cn("min-h-10 rounded-full px-3.5 text-[15px] transition-colors", pace === i ? (dark ? "bg-white/20" : "bg-ink text-bone") : dark ? "text-white/75 hover:text-white" : "text-muted hover:text-ink")}>{t(k)}</button>
      ))}
    </div>
  );
}

/** Play or pause, and the three paces. `children`: what else belongs in the row (for instance «Now»). */
export function PlayBar({ p, dark = true, className, children }: { p: PlayerState; dark?: boolean; className?: string; children?: React.ReactNode }) {
  const t = useTranslations("Player");
  if (!useFeature("playLines")) return children ? <div className={cn("flex flex-wrap items-center gap-2.5", className)}>{children}</div> : null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      <button type="button" aria-pressed={p.on} onClick={p.toggle} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border px-5 text-[15px] transition-colors", dark ? (p.on ? "border-[#E3C27E] text-[#E3C27E]" : "border-[#E3C27E] bg-[#E3C27E] text-[#170f0a] hover:bg-[#F0D59B]") : p.on ? "border-ink" : "border-ink bg-ink text-bone")}>
        <PlayMark on={p.on} className="h-3.5 w-3.5" />{t(p.on ? "pause" : "play")}
      </button>
      <PaceButtons pace={p.pace} setPace={p.setPace} dark={dark} className="max-sm:order-last max-sm:flex max-sm:basis-full max-sm:[&>button]:flex-1" />
      {children}
    </div>
  );
}
