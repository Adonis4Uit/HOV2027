"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { usePathname } from "@/i18n/navigation";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "hov.install";

/**
 * Invitation to install "House of Venus" as an app: after a few pages (or 40 seconds), never in the
 * installed app, at most once per visit; closed it rests 3 days, "Not now" 10 days, "Don't show again" for good. Android/desktop use the native prompt,
 * iPhone gets the illustrated steps (Share › Add to Home Screen).
 */
export function InstallPrompt() {
  const t = useTranslations("Install");
  const path = usePathname();
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const [views, setViews] = useState(0);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;
    try {
      const until = Number(localStorage.getItem(KEY) ?? 0);
      if (until > Date.now()) return;
      if (sessionStorage.getItem(KEY)) return;
    } catch { /* storage blocked */ }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent));
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
    };
    window.addEventListener("beforeinstallprompt", on);
    const timer = window.setTimeout(() => setShow(true), 40000);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    setViews((v) => v + 1);
  }, [path]);
  useEffect(() => {
    if (views >= 4) setShow(true);
  }, [views]);

  // Once seen in a visit, it does not come back on the next page.
  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch { /* storage blocked */ }
  }, [show]);
  const dismiss = (days = 10) => {
    setShow(false);
    try {
      localStorage.setItem(KEY, String(Date.now() + days * 86400000));
    } catch { /* storage blocked */ }
  };
  if (!show || (!evt && !ios) || path.startsWith("/admin") || path.startsWith("/checkout")) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] p-3 md:right-6 md:bottom-6 md:left-auto md:w-[400px] md:p-0" role="dialog" aria-labelledby="hov-install">
      <div className="relative animate-[hov-sheet-up_0.6s_cubic-bezier(.2,.9,.25,1)_both] overflow-hidden rounded-3xl bg-[#0C0B0D] p-6 text-[#EDE6DA] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] ring-1 ring-[#C9A46A]/30 md:rounded-2xl">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.35),transparent_65%)]" />
        <button type="button" onClick={() => dismiss(3)} aria-label={t("close")} className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full text-[#EDE6DA]/60 transition-colors hover:bg-white/10 hover:text-[#EDE6DA]"><Icon name="close" className="h-4 w-4" /></button>
        <div className="relative flex items-center gap-4 pr-10">
          <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[18px] shadow-lg ring-1 ring-white/10">
            <Image src="/brand/icon-192.png" alt="" fill sizes="64px" />
          </span>
          <div>
            <p id="hov-install" className="font-display text-2xl leading-tight">House of Venus</p>
            <p className="mt-1 text-xs text-[#EDE6DA]/60">{t("lead")}</p>
          </div>
        </div>
        <ul className="relative mt-5 space-y-2 text-sm">
          {(t.raw("benefits") as string[]).map((b, i) => (
            <li key={b} className="flex animate-[hov-fade_0.6s_both] gap-3" style={{ animationDelay: `${200 + i * 90}ms` }}><span className="text-[#C9A46A]">✦</span>{b}</li>
          ))}
        </ul>
        {evt ? (
          <div className="relative mt-6 flex gap-3">
            <button
              type="button"
              onClick={async () => {
                await evt.prompt();
                const r = await evt.userChoice.catch(() => null);
                setEvt(null);
                dismiss(r?.outcome === "accepted" ? 3650 : 14);
              }}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#C9A46A] text-[11px] font-medium tracking-[0.22em] text-[#0C0B0D] uppercase"
            >
              {t("install")}
            </button>
            <button type="button" onClick={() => dismiss()} className="h-12 px-4 text-[11px] tracking-[0.2em] text-[#EDE6DA]/60 uppercase hover:text-[#EDE6DA]">{t("later")}</button>
          </div>
        ) : (
          <ol className="relative mt-6 space-y-3 border-t border-[#EDE6DA]/10 pt-5 text-sm">
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDE6DA]/10">
                {/* iOS share glyph */}
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#6CA8FF]" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" /></svg>
              </span>
              {t("ios1")}
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDE6DA]/10 text-lg">＋</span>
              {t("ios2")}
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDE6DA]/10 font-display text-[#C9A46A]">♀</span>
              {t("ios3")}
            </li>
          </ol>
        )}
        <button type="button" onClick={() => dismiss(3650)} className="relative mt-4 w-full text-center text-[10px] tracking-[0.2em] text-[#EDE6DA]/40 uppercase underline-offset-4 hover:text-[#EDE6DA]/80 hover:underline">{t("never")}</button>
      </div>
    </div>
  );
}
