"use client";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { adminPlace, forgetAdminPlace, type AdminPlace } from "@/lib/admin-back";
import { shellOf } from "@/lib/shells";

const T = { back: { pl: "Wróć do panelu", en: "Back to the dashboard", it: "Torna al pannello" }, close: { pl: "Ukryj", en: "Hide", it: "Nascondi" } } as const;

/**
 * On the pages opened from the dashboard: a small button that leads back to where one was working. Back in the dashboard, the
 * page returns to the same height. Nobody else ever sees it.
 */
export function AdminBack() {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as "pl" | "en" | "it";
  const path = usePathname();
  const [p, setP] = useState<AdminPlace | null>(null);
  useEffect(() => {
    const read = () => {
      const x = adminPlace();
      if (shellOf(location.pathname) !== "admin") { setP(x); return; }
      setP(null);
      if (!x || x.url.split("?")[0] !== location.pathname) return;
      forgetAdminPlace();
      // The list may still be growing: try for a moment, and stop as soon as the person scrolls.
      let n = 0, mine = false;
      const stop = () => { if (!mine) n = 99; };
      addEventListener("wheel", stop, { passive: true, once: true }); addEventListener("touchmove", stop, { passive: true, once: true });
      const id = window.setInterval(() => { mine = true; if (Math.abs(scrollY - x.y) > 4 && n < 12) window.scrollTo({ top: x.y, behavior: "instant" }); mine = false; if (++n >= 12) window.clearInterval(id); }, 120);
    };
    read();
    window.addEventListener("pageshow", read);
    return () => window.removeEventListener("pageshow", read);
  }, [path]);
  if (!p) return null;
  return (
    <div className="fixed top-[76px] left-1/2 z-[65] flex -translate-x-1/2 items-center rounded-full border border-[#C6A15B]/60 bg-[#17151A]/95 text-white shadow-xl backdrop-blur">
      <a href={p.url} className="flex min-h-11 items-center gap-2 pr-2 pl-4 text-sm whitespace-nowrap"><span aria-hidden className="text-[#E6CB91]">←</span> {T.back[L]}</a>
      <button type="button" aria-label={T.close[L]} onClick={() => { forgetAdminPlace(); setP(null); }} className="grid h-11 w-11 place-items-center text-white/60">✕</button>
    </div>
  );
}
