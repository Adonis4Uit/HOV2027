"use client";
import { Say } from "@/components/mine/Voice";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { signAspect } from "@/lib/passports";
import { PALETTES } from "@/lib/style";
import { useMyChart } from "./useMyChart";

const SCORE = { same: 5, trine: 5, sextile: 4, opposition: 4, quiet: 3, square: 3 } as const;

/**
 * "Your Venus today", a home-screen-like widget: the Venus of the day passing over yours, a mood meter,
 * the colour of the day from your palette and the Moon's note. Shareable in one tap.
 */
export function VenusTodayWidget({ venusSign, moonSign }: { venusSign: Sign; moonSign: Sign }) {
  const t = useTranslations("HovApp.widget");
  const tin = useTranslations("SignsIn");
  const ty = useTranslations("YourDay");
  const { chart, birth } = useMyChart();
  const [shared, setShared] = useState(false);
  if (!birth.date || !chart) return null;
  const mine = chart.venus.sign as Sign;
  const asp = signAspect(venusSign, mine);
  const moon = signAspect(moonSign, mine);
  const score = SCORE[asp];
  const day = Math.floor(Date.now() / 86_400_000);
  const colour = PALETTES[mine][day % PALETTES[mine].length]!;
  const share = async () => {
    const text = `${t("title")}: ${t(`venus.${asp}.title`)} — ${t(`venus.${asp}.text`)}`;
    try {
      if (navigator.share) await navigator.share({ text, url: window.location.href });
      else await navigator.clipboard?.writeText(text);
      setShared(true);
      setTimeout(() => setShared(false), 2200);
    } catch { /* cancelled */ }
  };
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-[color:var(--app-gold)]/35 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.5),rgb(var(--app-deep)/.85)_70%)] p-5 shadow-[0_24px_60px_-30px_rgb(var(--app-halo)/.8)]">
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgb(var(--app-halo)/.55),transparent_65%)] blur-xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] text-[color:var(--app-gold)]">{t("title")}</p>
          <p className="mt-1 text-[13px] text-[color:var(--app-ink)]/70">{t("lead", { mine: tin(mine), now: tin(venusSign) })}</p>
        </div>
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_30%_25%,var(--app-orb1),var(--app-orb2)_60%,var(--app-orb3))] text-[color:var(--app-bg)] shadow-[0_0_20px_rgb(var(--app-halo)/.6)]">
          <Icon name={ZODIAC_ICONS[mine]} className="h-6 w-6" />
        </span>
      </div>
      <p className="relative mt-4 font-display text-[1.7rem] leading-[1.08]">{t(`venus.${asp}.title`)}</p>
      <p className="relative mt-1.5 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t(`venus.${asp}.text`)}</p>
      <div className="relative mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="flex min-w-0 flex-col items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/20 px-1.5 py-3">
          <p className="text-[13px] leading-tight text-balance text-[color:var(--app-ink)]/65">{t("mood")}</p>
          <p className="text-[13px] leading-none whitespace-nowrap text-[color:var(--app-glow)]" aria-label={`${score}/5`}>{"♥".repeat(score)}<span className="opacity-25">{"♥".repeat(5 - score)}</span></p>
        </div>
        <div className="flex min-w-0 flex-col items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/20 px-1.5 py-3">
          <p className="text-[13px] leading-tight text-balance text-[color:var(--app-ink)]/65">{t("colour")}</p>
          <span className="block h-5 w-5 rounded-full ring-1 ring-white/30" style={{ background: colour }} />
        </div>
        <div className="flex min-w-0 flex-col items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/20 px-1.5 py-3">
          <p className="text-[13px] leading-tight text-balance text-[color:var(--app-ink)]/65">{t("moon")}</p>
          <p className="max-w-full truncate text-[14px] leading-none">{tin(moonSign)}</p>
        </div>
      </div>
      <p className="relative mt-3 text-[14px] leading-relaxed text-[color:var(--app-ink)]/75"><span className="text-[color:var(--app-gold)]">☽</span> <Say k={`day.${moon}`}>{ty(`aspect.${moon}.text` as "aspect.same.text")}</Say></p>
      <div className="relative mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={share} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[color:var(--app-gold)] px-5 text-[15px] text-[color:var(--app-bg)]">
          <Icon name="external" className="h-3.5 w-3.5" /> {shared ? t("shared") : t("share")}
        </button>
        <Link href={`/hovapp/venus/${mine}`} className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-5 text-[15px]">{t("open")} →</Link>
      </div>
    </section>
  );
}
