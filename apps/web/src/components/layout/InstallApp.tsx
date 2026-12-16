"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { useInstall } from "./installStore";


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
 * «Install House of Venus»: Android/desktop Chrome get the browser's own window; iPhone gets the two-step hint
 * (Share › Add to Home Screen). Hidden once the site runs installed. `top` = the card at the top of the menu.
 */
export function InstallApp({ className, variant = "button" }: { className?: string; variant?: "button" | "top" }) {
  const t = useTranslations("Nav");
  const { offer, can, run } = useInstall();
  const [hint, setHint] = useState(false);
  if (!offer) return null;
  const press = async () => {
    if (can) await run();
    else setHint((h) => !h);
  };
  if (variant === "top")
    return (
      <div className={className}>
        <button type="button" onClick={() => void press()} className="flex w-full items-center gap-3 rounded-2xl border border-gold/50 bg-gold/10 p-3 pr-4 text-left transition-colors hover:bg-gold/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl shadow-sm" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] leading-snug tracking-[0.2em] uppercase">{t("install")}</span>
            <span className="mt-0.5 block text-xs leading-snug text-muted">{t("installLead")}</span>
          </span>
          <Icon name="arrow" className="h-4 w-4 shrink-0 text-gold" />
        </button>
        {hint && <p className="mt-2 px-1 text-xs leading-relaxed text-muted">{t("installIos")}</p>}
      </div>
    );
  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => void press()}
        className={cn("flex min-h-11 w-full items-center justify-center gap-3 border border-gold/60 bg-gold/10 px-4 py-2 text-center text-[11px] leading-snug tracking-[0.22em] uppercase transition-colors hover:bg-gold/20")}
      >
        <Icon name="star" className="h-4 w-4 shrink-0 text-gold" /> {t("install")}
      </button>
      {hint && <p className="mt-2 text-xs leading-relaxed text-muted">{t("installIos")}</p>}
    </div>
  );
}
