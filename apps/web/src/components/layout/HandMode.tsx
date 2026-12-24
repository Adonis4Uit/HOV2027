"use client";
// One-hand mode (idea 44): chosen in «Reading comfort» (footer). A small handle at the side of the thumb brings the top of the
// page down for a moment; it goes back by itself after a tap, a scroll or eight seconds. Phones only.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export const HAND_KEY = "hov.hand";
export type Hand = "" | "left" | "right";
export const readHand = (): Hand => { try { const v = localStorage.getItem(HAND_KEY); return v === "left" || v === "right" ? v : ""; } catch { return ""; } };
export const saveHand = (h: Hand) => { try { if (h) localStorage.setItem(HAND_KEY, h); else localStorage.removeItem(HAND_KEY); } catch { /* storage blocked */ } window.dispatchEvent(new Event("hov:hand")); };

export function HandMode() {
  const t = useTranslations("HandMode");
  const [hand, setHand] = useState<Hand>(""), [down, setDown] = useState(false);
  useEffect(() => { const f = () => setHand(readHand()); f(); window.addEventListener("hov:hand", f); return () => window.removeEventListener("hov:hand", f); }, []);
  useEffect(() => {
    const h = document.documentElement;
    if (!down) { h.removeAttribute("data-pulled"); return; }
    h.setAttribute("data-pulled", "1");
    const off = () => setDown(false), id = window.setTimeout(off, 8000);
    // After the page has moved: any scroll or tap on something puts it back.
    const a = window.setTimeout(() => { window.addEventListener("scroll", off, { once: true, passive: true }); window.addEventListener("click", off, { once: true }); }, 350);
    return () => { clearTimeout(id); clearTimeout(a); window.removeEventListener("scroll", off); window.removeEventListener("click", off); h.removeAttribute("data-pulled"); };
  }, [down]);
  if (!hand) return null;
  return (
    <button type="button" aria-pressed={down} aria-label={down ? t("back") : t("pull")} onClick={(e) => { e.stopPropagation(); setDown((v) => !v); }}
      className={cn("fixed bottom-[calc(11.5rem+env(safe-area-inset-bottom))] z-[55] grid h-16 w-9 place-items-center border border-gold/60 bg-bg/90 text-gold shadow-lg backdrop-blur-sm md:hidden", hand === "right" ? "right-0 rounded-l-2xl border-r-0" : "left-0 rounded-r-2xl border-l-0")}>
      <svg viewBox="0 0 12 18" className={cn("h-5 w-4 transition-transform duration-500", down && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 2v13M1.5 10.5 6 15l4.5-4.5" /></svg>
    </button>
  );
}

/** The choice inside «Reading comfort». */
export function HandChoice() {
  const t = useTranslations("HandMode"), [h, setH] = useState<Hand>("");
  useEffect(() => setH(readHand()), []);
  return (
    <div className="border-b border-current/10 py-3.5 md:hidden">
      <p className="text-sm">{t("label")}</p>
      <div className="mt-2 grid grid-cols-3 gap-2">{(["", "left", "right"] as Hand[]).map((k) => <button key={k || "off"} type="button" aria-pressed={h === k} onClick={() => { setH(k); saveHand(k); }} className={cn("min-h-11 rounded-xl border text-sm", h === k ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/15")}>{t(k || "off")}</button>)}</div>
      <p className="mt-2 text-xs text-muted">{t("hint")}</p>
    </div>
  );
}
