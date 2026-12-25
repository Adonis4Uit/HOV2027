"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LevelChoice } from "@/components/layout/ReadLevel";
import { useFeature } from "@/components/ui/SiteUi";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PackKeeper } from "./OfflineCard";

export type A11y = { text: "md" | "lg" | "xl"; contrast: boolean; motion: boolean };
const KEY = "hov.app.a11y";
export const A11Y_DEFAULT: A11y = { text: "md", contrast: false, motion: true };
export const readA11y = (): A11y => {
  try {
    return { ...A11Y_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return A11Y_DEFAULT;
  }
};
function apply(a: A11y | null) {
  const h = document.documentElement;
  if (!a) {
    for (const k of ["a11yText", "a11yContrast", "a11yMotion"]) delete h.dataset[k];
    return;
  }
  if (a.text === "md") delete h.dataset.a11yText; else h.dataset.a11yText = a.text;
  if (a.contrast) h.dataset.a11yContrast = "1"; else delete h.dataset.a11yContrast;
  if (!a.motion) h.dataset.a11yMotion = "0"; else delete h.dataset.a11yMotion;
}

/**
 * The app's own system pieces: reading options (bigger text, more contrast, less motion), the offline copy
 * (service worker) and a small "offline" notice. Each one follows its switch in Admin › Features.
 */
export function AppSystem() {
  const a11yOn = useFeature("a11y");
  const offlineOn = useFeature("offline");
  const t = useTranslations("Extras.app");
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (!a11yOn) return;
    apply(readA11y());
    const on = () => apply(readA11y());
    window.addEventListener("hov:a11y", on);
    return () => {
      window.removeEventListener("hov:a11y", on);
      apply(null);
    };
  }, [a11yOn]);
  useEffect(() => {
    if (!offlineOn) return;
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const set = () => setOnline(navigator.onLine);
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
    return () => {
      window.removeEventListener("online", set);
      window.removeEventListener("offline", set);
    };
  }, [offlineOn]);
  // A clear line when the network goes away, then a small chip that does not cover the page.
  const path = usePathname();
  const needs = /^\/hovapp\/(reports|boards|twin|login|scanner\/wardrobe)/.test(path);
  const [big, setBig] = useState(true);
  useEffect(() => {
    if (online) return;
    setBig(true);
    const id = setTimeout(() => setBig(false), 6000);
    return () => clearTimeout(id);
  }, [online, path]);
  if (!offlineOn) return null;
  if (online) return <PackKeeper />;
  return big || needs ? (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4" role="status">
      <span className="rounded-full border border-[color:var(--app-gold)]/50 bg-[color:var(--app-panel)] px-4 py-2 text-center text-[11px] leading-snug tracking-[0.11em] text-[color:var(--app-glow)] uppercase shadow-lg">{needs ? t("offlinePart") : t("offline")}</span>
    </div>
  ) : (
    <span role="status" className="pointer-events-none fixed top-[calc(4.35rem+env(safe-area-inset-top))] right-3 z-50 rounded-full border border-[color:var(--app-gold)]/40 bg-[color:var(--app-panel)]/90 px-2.5 py-0.5 text-[10px] tracking-[0.08em] text-[color:var(--app-glow)] uppercase">{t("offlineChip")}</span>
  );
}

/** Settings card: text size, contrast and motion. */
export function AppReadingOptions() {
  const t = useTranslations("Extras.app");
  const a11yOn = useFeature("a11y");
  const [a, setA] = useState<A11y>(A11Y_DEFAULT);
  useEffect(() => setA(readA11y()), []);
  const put = (n: A11y) => {
    setA(n);
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event("hov:a11y"));
  };
  if (!a11yOn) return <section id="reading" className="scroll-mt-24"><LevelChoice app /></section>;
  const chip = (on: boolean) => cn("min-h-10 rounded-full border px-4 py-2 text-center text-[11px] leading-snug tracking-[0.13em] uppercase transition-colors", on ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/15 hover:border-[color:var(--app-gold)]");
  return (
    <section id="reading" className="scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("optsKicker")}</p>
      {a11yOn && (
        <div className="mt-4 space-y-6">
          <LevelChoice app />
          <div>
            <p className="text-sm">{t("textSize")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["md", "lg", "xl"] as const).map((s) => <button key={s} type="button" onClick={() => put({ ...a, text: s })} className={chip(a.text === s)}>{t(`size.${s}`)}</button>)}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => put({ ...a, contrast: !a.contrast })} className={chip(a.contrast)}>{t("contrast")}</button>
            <button type="button" onClick={() => put({ ...a, motion: !a.motion })} className={chip(!a.motion)}>{t("lessMotion")}</button>
            <button type="button" onClick={() => put(A11Y_DEFAULT)} className={chip(false)}>{t("reset")}</button>
          </div>
        </div>
      )}
    </section>
  );
}
