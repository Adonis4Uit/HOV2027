"use client";
// 3D idea 49 (22/12): the neon sign of the house over the auctions. Quiet when nothing is on, lit when an auction is live, beating
// in the last hour. Tubes are layers of light and shadow, so it weighs nothing.
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export function NeonSign({ ends, labels: t }: { /** Closing time of the live auction that ends first. */ ends: string | null; labels: { off: string; live: string; last: string } }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = window.setInterval(() => setNow(Date.now()), 15_000); return () => window.clearInterval(id); }, []);
  const left = ends && now ? Date.parse(ends) - now : null;
  const live = left !== null && left > 0, last = live && left < 3_600_000;
  const glow = (c: string) => (live ? `0 0 4px #fff, 0 0 12px ${c}, 0 0 28px ${c}, 0 0 60px ${c}` : "0 0 2px rgba(255,255,255,.25)");
  return (
    <div className="relative mx-auto mb-12 max-w-[1200px] overflow-hidden rounded-3xl bg-[#120D12] bg-[repeating-linear-gradient(0deg,rgba(255,255,255,.035)_0_2px,transparent_2px_34px),repeating-linear-gradient(90deg,rgba(255,255,255,.025)_0_2px,transparent_2px_74px)] px-5 py-12 text-center [perspective:900px] md:py-16">
      <span aria-hidden className={cn("absolute inset-0 bg-[radial-gradient(50%_70%_at_50%_45%,rgba(255,80,140,.32),transparent)] transition-opacity duration-1000", live ? "opacity-100" : "opacity-0")} />
      <div className={cn("relative [transform:rotateX(6deg)_rotateY(-9deg)]", last && "motion-safe:animate-[hovNeon_1.1s_ease-in-out_infinite]")}>
        <p className="font-display text-[clamp(2.4rem,9vw,6rem)] leading-none [paint-order:stroke]" style={{ color: live ? "#FFE3EE" : "#5A4650", textShadow: `${glow("#FF4F91")}, 3px 5px 0 rgba(0,0,0,.45)` }}>House of Venus</p>
        <p className="mt-5 inline-block rounded-full border-2 px-6 py-2 text-[clamp(1rem,3vw,1.4rem)]" style={{ color: live ? "#FFF1CC" : "#6B5C4C", borderColor: live ? "#FFD27A" : "#4A3E33", textShadow: live ? "0 0 8px #FFB53E, 0 0 22px #FF9A1F" : "none", boxShadow: live ? "0 0 10px #FFB53E, 0 0 30px rgba(255,160,40,.45), inset 0 0 10px rgba(255,180,60,.6)" : "none" }}>{last ? t.last : live ? t.live : t.off}</p>
      </div>
    </div>
  );
}
