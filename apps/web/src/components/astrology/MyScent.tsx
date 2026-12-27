"use client";
// N97: the scent always follows the Venus being looked at. It opens on the visitor's own Venus when we know it, otherwise on the one in the sky; the other ten are a tap away.
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { VenusPerfume } from "./VenusPerfume";

export function MyScent({ now, app, className }: { /** The sign of Venus in the sky today. */ now: Sign; app?: boolean; className?: string }) {
  const t = useTranslations("Perfume"), tin = useTranslations("SignsIn"), ts = useTranslations("Signs"), on = useFeature("perfume"), { chart, ready } = useMyChart(), [pick, setPick] = useState<"now" | Sign | null>(null);
  if (!on) return null;
  const mine = chart?.venus.sign ?? null, whose = pick === null ? (mine ? "mine" : "now") : pick === "now" ? "now" : pick === mine ? "mine" : "sign", sign = whose === "mine" ? mine! : whose === "now" ? now : (pick as Sign), up = whose === "mine" ? "Mine" : whose === "now" ? "Now" : "Sign";
  const pill = (go: boolean, label: string, act: () => void) => <button type="button" aria-pressed={go} onClick={act} className={cn("inline-flex min-h-12 items-center rounded-full border px-5 text-[16px] transition-colors", go ? "border-gold bg-gold/15" : app ? "border-white/25 hover:border-gold" : "border-hairline hover:border-gold")}>{label}</button>;
  return (
    <div data-sign-wait={ready ? undefined : ""} className={cn("grid items-center gap-8", !app && "md:grid-cols-2 md:gap-14", className)}>
      <div className="min-w-0">
        <h2 className={cn("font-display leading-[1]", app ? "text-[clamp(1.9rem,7vw,2.7rem)]" : "text-[clamp(2.2rem,4.6vw,3.6rem)]")} aria-live="polite">{t(`head${up}`, { sign: tin(sign) })}</h2>
        <p className={cn("mt-4 max-w-md text-[17px] leading-relaxed", app ? "opacity-80" : "text-muted")}>{t(`text${up}`, { sign: tin(sign) })}</p>
        <div role="group" aria-label={t("whose")} className="mt-6 flex flex-wrap items-center gap-2.5">
          {mine ? pill(whose === "mine", t("mineB"), () => setPick(null)) : <Link href={app ? "/hovapp/chart" : "/calculator"} className={cn("inline-flex min-h-12 items-center rounded-full border border-dashed px-5 text-[16px] hover:border-gold", app ? "border-white/30" : "border-hairline")}>{t("add")}</Link>}
          {pill(whose === "now", t("nowB"), () => setPick("now"))}
        </div>
        <p className={cn("mt-6 text-[15.5px]", app ? "opacity-70" : "text-muted")}>{t("others")}</p>
        <div role="group" aria-label={t("kickSign")} className="mt-3 grid max-w-md grid-cols-6 gap-2">{SIGNS.map((s) => <button key={s} type="button" aria-pressed={s === sign} aria-label={ts(s)} title={ts(s)} onClick={() => setPick(s)} className={cn("grid h-12 place-items-center rounded-2xl border transition-colors", s === sign ? "border-gold bg-gold/15 text-gold" : app ? "border-white/20 hover:border-gold" : "border-hairline hover:border-gold")}><SignGlyph sign={s} className="h-5 w-5" /></button>)}</div>
      </div>
      <VenusPerfume key={sign} sign={sign} whose={whose} dark={app} className="hov-rise mx-auto w-full max-w-xl" />
    </div>
  );
}
