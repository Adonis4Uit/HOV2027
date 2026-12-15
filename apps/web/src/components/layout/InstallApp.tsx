"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registers the service worker once (production only). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const go = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }, []);
  return null;
}

/**
 * "Install the app": Android/desktop Chrome get the native prompt; iPhone gets the two-step hint
 * (Share › Add to Home Screen). Hidden once the site runs installed.
 */
export function InstallApp({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
    };
    window.addEventListener("beforeinstallprompt", on);
    const done = () => setInstalled(true);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (installed || (!evt && !ios)) return null;
  return (
    <div className={className}>
      <button
        type="button"
        onClick={async () => {
          if (evt) {
            await evt.prompt();
            await evt.userChoice.catch(() => null);
            setEvt(null);
          } else setHint((h) => !h);
        }}
        className={cn("flex h-11 w-full items-center justify-center gap-3 border border-gold/60 bg-gold/10 text-[11px] tracking-[0.22em] uppercase transition-colors hover:bg-gold/20")}
      >
        <Icon name="star" className="h-4 w-4 text-gold" /> {t("install")}
      </button>
      {hint && <p className="mt-2 text-xs leading-relaxed text-muted">{t("installIos")}</p>}
    </div>
  );
}
