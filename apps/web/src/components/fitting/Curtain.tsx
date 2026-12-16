"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  plum: ["#5A1238", "#2A0719", "#8E2A5C"],
  noir: ["#1B1A1D", "#050506", "#3A373F"],
  ivory: ["#E9DFCB", "#B9AC92", "#FFF8E8"],
  emerald: ["#0F4A33", "#062216", "#1E7A54"],
} as const;
export type CurtainTone = keyof typeof TONES;

/**
 * The fitting room opens like a real one: two heavy curtains hang closed for a moment under a brass rail, the sign
 * shows, then they part. Once per visit unless `every` (Admin › HOV APP › Look). Skipped for reduced motion.
 */
export function Curtain({ tone = "plum", every = false, title, kicker, storageKey = "hov.curtain" }: { tone?: CurtainTone; every?: boolean; title: string; kicker?: string; storageKey?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!every && sessionStorage.getItem(storageKey)) return;
      sessionStorage.setItem(storageKey, "1");
    } catch { /* storage blocked: play it */ }
    setShow(true);
    const id = window.setTimeout(() => setShow(false), 2500);
    return () => window.clearTimeout(id);
  }, [every, storageKey]);
  if (!show) return null;
  const [a, b, c] = TONES[tone];
  const dark = tone !== "ivory";
  const cloth = {
    backgroundImage: `repeating-linear-gradient(90deg, ${b} 0, ${a} 22px, ${c} 34px, ${a} 46px, ${b} 68px), linear-gradient(180deg, rgba(0,0,0,.35), transparent 18%, transparent 80%, rgba(0,0,0,.5))`,
    backgroundBlendMode: "multiply, normal" as const,
  };
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      <span className="hov-curtain-l absolute inset-y-0 left-0 w-[51%] origin-top-left shadow-[20px_0_60px_rgba(0,0,0,.55)]" style={cloth} />
      <span className="hov-curtain-r absolute inset-y-0 right-0 w-[51%] origin-top-right shadow-[-20px_0_60px_rgba(0,0,0,.55)]" style={cloth} />
      {/* The brass rail and its rings */}
      <span className="absolute inset-x-0 top-0 h-3 animate-[hov-curtain-sign_2.4s_ease_both] bg-[linear-gradient(180deg,#F3D58C,#9A7430_60%,#5E4417)] shadow-[0_4px_14px_rgba(0,0,0,.6)]" />
      <div className="absolute inset-0 flex animate-[hov-curtain-sign_2.2s_ease_both] flex-col items-center justify-center px-8 text-center">
        <span className={cn("rounded-full border px-8 py-6 backdrop-blur-sm", dark ? "border-[#E8C97A]/70 bg-black/35 text-[#FFE9B8]" : "border-[#6B4A16]/60 bg-white/45 text-[#3A2608]")}>
          {kicker && <span className="block text-[10px] tracking-[0.34em] uppercase opacity-80">{kicker}</span>}
          <span className="mt-1 block font-display text-3xl leading-tight sm:text-5xl">{title}</span>
        </span>
      </div>
    </div>
  );
}
