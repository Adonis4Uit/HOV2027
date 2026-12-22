"use client";
// Idea 104 (22/12): a short guided tour. It starts only when asked (Home, Help centre), lights one thing at a time and saves nothing.
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

const OPEN = "hov:tour";
export const openTour = () => window.dispatchEvent(new Event(OPEN));
/** What each step lights: the first element that is on the screen wins; a step with none of them is skipped. */
const STEPS: [string, string][] = [
  ["menu", "[data-tour=menu], .hov-hd-link"], ["search", "[data-tour=search]"], ["account", "[data-tour=account]"], ["bag", "[data-tour=bag]"],
  ["bar", ".hov-bottombar"], ["dock", "[data-tour=dock]"],
];
type Box = { x: number; y: number; w: number; h: number };
const find = (sel: string): Box | null => {
  for (const e of document.querySelectorAll<HTMLElement>(sel)) { const r = e.getBoundingClientRect(); if (r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  return null;
};

export function SiteTour() {
  const t = useTranslations("SiteTour");
  const [list, setList] = useState<string[] | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const next = useRef<HTMLButtonElement>(null), back = useRef<HTMLElement | null>(null);
  const close = useCallback(() => { setList(null); back.current?.focus?.(); }, []);
  useEffect(() => {
    const on = () => { back.current = document.activeElement as HTMLElement | null; window.scrollTo({ top: 0 }); setTimeout(() => { setI(0); setList(["hello", ...STEPS.filter(([, s]) => find(s)).map(([k]) => k), "end"]); }, 350); };
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  const key = list?.[i] ?? null;
  useEffect(() => {
    if (!key) return;
    const at = () => setBox(find(STEPS.find(([k]) => k === key)?.[1] ?? "none") ?? null);
    at(); next.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("resize", at); addEventListener("keydown", esc);
    return () => { removeEventListener("resize", at); removeEventListener("keydown", esc); };
  }, [key, close]);
  if (!list || !key) return null;
  const low = !!box && box.y + box.h / 2 > innerHeight / 2, pad = 8;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t("title")} className="fixed inset-0 z-[120]">
      <button type="button" aria-label={t("close")} tabIndex={-1} onClick={close} className="absolute inset-0 h-full w-full cursor-default" />
      {/* The light: one box with a huge shadow, so the rest gets dark. */}
      <span aria-hidden className="pointer-events-none absolute rounded-2xl ring-2 ring-[#E3BE74] transition-all duration-500 motion-reduce:transition-none" style={box ? { left: box.x - pad, top: box.y - pad, width: box.w + pad * 2, height: box.h + pad * 2, boxShadow: "0 0 0 200vmax rgba(10,7,14,.78), 0 0 34px 6px rgba(227,190,116,.45)" } : { left: "50%", top: "50%", width: 0, height: 0, opacity: 1, boxShadow: "0 0 0 200vmax rgba(10,7,14,.78)" }} />
      <div className={cn("absolute inset-x-4 mx-auto max-w-md rounded-[20px] bg-bg p-6 text-ink shadow-2xl", !box && "top-1/2 -translate-y-1/2")} style={box ? (low ? { bottom: innerHeight - box.y + 24 } : { top: box.y + box.h + 24 }) : undefined}>
        <p className="font-display text-2xl leading-tight">{t(`${key}.t` as "hello.t")}</p>
        <p aria-live="polite" className="mt-2 text-[15px] leading-relaxed">{t(`${key}.d` as "hello.d")}</p>
        <div className="mt-5 flex items-center justify-between gap-4">
          <span aria-hidden className="flex gap-1.5">{list.map((k, j) => <span key={k} className={cn("h-1.5 rounded-full transition-all", j === i ? "w-5 bg-gold" : "w-1.5 bg-hairline")} />)}</span>
          <span className="flex gap-2">
            {i < list.length - 1 && <button type="button" onClick={close} className="min-h-11 px-3 text-[14px] text-muted">{t("skip")}</button>}
            <button ref={next} type="button" onClick={() => (i < list.length - 1 ? setI(i + 1) : close())} className="min-h-11 rounded-full bg-ink px-6 text-[14px] text-bg">{t(i < list.length - 1 ? "next" : "done")}</button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** «Show me around», for the Help centre. */
export function TourButton({ className }: { className?: string }) {
  const t = useTranslations("SiteTour");
  return <button type="button" onClick={openTour} className={className}>{t("start")}</button>;
}
