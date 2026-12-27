"use client";
import { useTranslations } from "next-intl";
import type { Sign } from "@hov/astro/zodiac";
import { PerfumeBottle } from "./PerfumeBottle";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";

/** The scent family of a Venus sign (a direction, not a brand). Switch: Admin › HOV APP › Features › Perfume. */
export function VenusPerfume({ sign, className, dark = false, whose = "sign" }: { sign: Sign; className?: string; dark?: boolean; /** Whose Venus it is: the visitor's, the one in the sky now, or a sign picked by hand. */ whose?: "mine" | "now" | "sign" }) {
  const t = useTranslations("Perfume");
  const tin = useTranslations("SignsIn");
  const on = useFeature("perfume");
  const deep = useFeature("perfume3d");
  if (!on) return null;
  return (
    <section className={cn("relative overflow-hidden rounded-3xl border p-6", dark ? "border-white/10 bg-white/[0.03]" : "border-hairline bg-surface", className)}>
      {!deep && <svg aria-hidden viewBox="0 0 64 80" className="absolute -right-3 -bottom-4 h-32 w-28 opacity-[0.12]" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="14" y="26" width="36" height="46" rx="8" /><path d="M24 26v-8h16v8M28 18v-6h8v6M8 14c6-4 10-4 14 0" />
      </svg>}
      <p className={cn("text-[11px] tracking-[0.24em] uppercase", dark ? "text-[color:var(--app-gold)]" : "text-gold")}>{t(whose === "mine" ? "kicker" : whose === "now" ? "kickNow" : "kickSign")}</p>
      <h3 className="mt-2 font-display text-2xl leading-tight">{t("title", { sign: tin(sign) })}</h3>
      <p className="mt-1 font-display text-lg italic opacity-80">{t(`signs.${sign}.family`)}</p>
      {deep && <PerfumeBottle sign={sign} notes={t(`signs.${sign}.notes`).split("·").map((x) => x.trim())} label={t("notes")} className="mt-3" />}
      <dl className="mt-4 space-y-3 text-sm">
        <div><dt className="text-[11px] tracking-[0.16em] uppercase opacity-60">{t("notes")}</dt><dd className="mt-1">{t(`signs.${sign}.notes`)}</dd></div>
        <div><dt className="text-[11px] tracking-[0.16em] uppercase opacity-60">{t("how")}</dt><dd className="mt-1 leading-relaxed opacity-85">{t(`signs.${sign}.how`)}</dd></div>
      </dl>
      <p className="mt-4 text-[11px] opacity-55">{t("tip")}</p>
    </section>
  );
}
