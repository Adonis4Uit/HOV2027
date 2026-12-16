"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";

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
  if (online || !offlineOn) return null;
  return (
    <div className="fixed inset-x-0 top-[calc(4.2rem+env(safe-area-inset-top))] z-50 flex justify-center px-4" role="status">
      <span className="rounded-full border border-[color:var(--app-gold)]/50 bg-[color:var(--app-panel)] px-4 py-2 text-center text-[10px] leading-snug tracking-[0.18em] text-[color:var(--app-glow)] uppercase shadow-lg">{t("offline")}</span>
    </div>
  );
}

/** Settings card: text size, contrast, motion and the offline copy of the app. */
export function AppReadingOptions() {
  const t = useTranslations("Extras.app");
  const a11yOn = useFeature("a11y");
  const offlineOn = useFeature("offline");
  const [a, setA] = useState<A11y>(A11Y_DEFAULT);
  const [saved, setSaved] = useState<"" | "busy" | "ok" | "no">("");
  useEffect(() => setA(readA11y()), []);
  const put = (n: A11y) => {
    setA(n);
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event("hov:a11y"));
  };
  const keepOffline = async () => {
    setSaved("busy");
    try {
      const reg = await navigator.serviceWorker?.ready;
      const loc = location.pathname.split("/")[1] || "pl";
      const pages = ["", "/venus", "/oracle", "/me", "/more", "/rituals", "/diary", "/course", "/wheel"].map((p) => `/${loc}/hovapp${p}`);
      reg?.active?.postMessage({ type: "hov-cache", urls: pages });
      setSaved(reg?.active ? "ok" : "no");
    } catch {
      setSaved("no");
    }
  };
  if (!a11yOn && !offlineOn) return null;
  const chip = (on: boolean) => cn("min-h-10 rounded-full border px-4 py-2 text-center text-[10px] leading-snug tracking-[0.16em] uppercase transition-colors", on ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/15 hover:border-[color:var(--app-gold)]");
  return (
    <section id="reading" className="scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <p className="text-[10px] tracking-[0.3em] text-[color:var(--app-gold)] uppercase">{t("optsKicker")}</p>
      {a11yOn && (
        <div className="mt-4 space-y-4">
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
      {offlineOn && (
        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="text-sm">{t("offlineTitle")}</p>
          <p className="mt-1 text-xs leading-relaxed text-[color:var(--app-ink)]/60">{t("offlineText")}</p>
          <button type="button" onClick={() => void keepOffline()} className={cn(chip(saved === "ok"), "mt-3")}>{saved === "ok" ? t("offlineDone") : saved === "busy" ? "…" : saved === "no" ? t("offlineNo") : t("offlineKeep")}</button>
        </div>
      )}
    </section>
  );
}
