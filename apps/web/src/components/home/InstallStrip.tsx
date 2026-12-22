"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useInstall } from "@/components/layout/installStore";

const KEY = "hov.install.strip";

/**
 * Home: a slim line «Install the House of Venus web app». Only when it can be installed and is not installed yet
 * (phone, tablet or computer); ✕ hides it for 30 days. On/off and position in Admin › Sections › Home.
 */
export function InstallStrip() {
  const t = useTranslations("Install");
  const { offer, can, run } = useInstall();
  const [hidden, setHidden] = useState(true);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    try { setHidden(Number(localStorage.getItem(KEY) ?? 0) > Date.now()); } catch { setHidden(false); }
  }, []);
  if (!offer || hidden) return null;
  const close = () => {
    setHidden(true);
    try { localStorage.setItem(KEY, String(Date.now() + 30 * 86400000)); } catch { /* storage blocked */ }
  };
  return (
    <section className="mx-auto max-w-[1440px] hov-x py-6">
      <div className="relative flex flex-wrap items-center gap-4 border border-gold/40 bg-gold/[0.07] p-4 pr-12 sm:flex-nowrap md:px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-xl shadow-sm" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] leading-snug tracking-[0.22em] text-gold uppercase">{t("stripTitle")}</p>
          <p className="mt-1 text-sm leading-snug text-muted">{t("stripText")}</p>
          {hint && <p className="mt-2 text-xs leading-relaxed text-ink/80">{t("ios1")} › {t("ios2")}</p>}
        </div>
        <button type="button" onClick={() => void (can ? run() : setHint((h) => !h))} className="flex min-h-11 w-full shrink-0 items-center justify-center bg-ink px-6 text-center text-[11px] leading-snug tracking-[0.22em] text-bg uppercase transition-opacity hover:opacity-85 sm:w-auto">{t("stripCta")}</button>
        <button type="button" onClick={close} aria-label={t("close")} className="absolute top-1.5 right-1.5 flex h-10 w-10 items-center justify-center text-muted hover:text-ink">✕</button>
      </div>
    </section>
  );
}
