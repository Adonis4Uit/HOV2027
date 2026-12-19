"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { currentConsent, saveConsent, useConsent } from "@/lib/consent";

/** Content from Instagram, TikTok and similar loads only after a yes for «Outside content» (or just this once). */
export function ExternalGate({ provider, children, className, months = 12 }: { provider: string; children: React.ReactNode; className?: string; months?: number }) {
  const t = useTranslations("Legal.embed");
  const ok = useConsent("external");
  const [once, setOnce] = useState(false);
  if (ok || once) return <>{children}</>;
  const always = () => {
    const c = currentConsent();
    saveConsent({ preferences: !!c?.p, analytics: !!c?.a, external: true, marketing: !!c?.m }, months);
  };
  return (
    <div className={className ?? "flex min-h-[280px] w-full items-center justify-center rounded-2xl border border-hairline bg-surface p-6"}>
      <div className="max-w-sm text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gold/10 text-gold"><Icon name="shield" className="h-5 w-5" /></span>
        <p className="mt-3 font-display text-xl">{t("title")}</p>
        <p className="mt-2 text-sm text-muted">{t("body", { provider })}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setOnce(true)} className="inline-flex min-h-10 items-center rounded-full border border-hairline px-4 text-[11px] tracking-[0.14em] uppercase hover:border-gold">{t("load")}</button>
          <button type="button" onClick={always} className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-[11px] tracking-[0.14em] text-bg uppercase">{t("always")}</button>
        </div>
      </div>
    </div>
  );
}
