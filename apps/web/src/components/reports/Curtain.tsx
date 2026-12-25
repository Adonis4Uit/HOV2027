"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const KEY = (id: string) => `hov_curtain_${id}`;
const SKIP = { pl: "Dotknij, aby pominąć", en: "Tap to skip", it: "Tocca per saltare" } as const;

/**
 * The report's little theatre (3D idea 40): the first time a ready report is opened on this device, two velvet curtains
 * cover the whole screen with the title, then part on the report in one movement. A tap opens them at once. Once per report (localStorage hov_curtain_<id>);
 * never with «reduce motion»; switch «reportCurtain». `force` shows it anyway (Admin › Lab Test).
 */
export function Curtain({ id, on = true, title, kicker, locale = "en", force = false, onEnd }: { id: string; on?: boolean; title?: string; kicker?: string; locale?: string; force?: boolean; onEnd?: () => void }) {
  const [phase, setPhase] = useState<"none" | "shut" | "open">("none");
  useEffect(() => {
    if (!on && !force) return;
    if (!force) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      try { if (localStorage.getItem(KEY(id))) return; } catch { return; }
    }
    setPhase("shut");
    const seen = () => { if (!force) try { localStorage.setItem(KEY(id), "1"); } catch { /* storage blocked */ } };
    // Remembered only once it really opened, so a reload in the first moments shows it again.
    const a = window.setTimeout(() => { setPhase("open"); seen(); }, 1500);
    return () => window.clearTimeout(a);
  }, [id, on, force]);
  // It goes away only when both halves are out of the screen.
  useEffect(() => {
    if (phase !== "open") return;
    const b = window.setTimeout(() => { setPhase("none"); onEnd?.(); }, 2600);
    return () => window.clearTimeout(b);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  if (phase === "none") return null;
  const open = phase === "open" ? "is-open" : "";
  return createPortal(
    <button type="button" onClick={() => { try { if (!force) localStorage.setItem(KEY(id), "1"); } catch { /* storage blocked */ } if (phase === "shut") return setPhase("open"); setPhase("none"); onEnd?.(); }} className="fixed inset-0 z-[120] cursor-pointer overflow-hidden" aria-label={SKIP[locale as "pl"] ?? SKIP.en}>
      <span className={`hov-sipario hov-sipario-l ${open}`} />
      <span className={`hov-sipario hov-sipario-r ${open}`} />
      <span className={`hov-sipario-top ${open}`} />
      <span className={`absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-[#F3E2B8] transition-opacity duration-700 ${phase === "open" ? "opacity-0" : "animate-[hov-fade_.9s_both]"}`}>
        <span className="block font-display text-5xl text-[#C6A15B]">♀</span>
        {kicker && <span className="mt-4 block text-[11px] tracking-[0.26em] uppercase">{kicker}</span>}
        {title && <span className="mx-auto mt-3 block max-w-xl font-display text-[clamp(1.8rem,6vw,3.2rem)] leading-tight [text-shadow:0_2px_18px_rgba(0,0,0,.7)]">{title}</span>}
      </span>
      <span className={`absolute inset-x-0 bottom-8 text-center text-[11px] tracking-[0.16em] text-[#F3E2B8]/70 uppercase transition-opacity ${phase === "open" ? "opacity-0" : ""}`}>{SKIP[locale as "pl"] ?? SKIP.en}</span>
    </button>,
    document.body,
  );
}
