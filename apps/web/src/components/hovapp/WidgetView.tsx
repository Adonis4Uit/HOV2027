"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useLiveSky } from "@/lib/offline/live";
import type { Sign } from "@hov/astro/zodiac";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { shopDay } from "@/lib/lunar-shop";
import { COLOURS } from "@/lib/style";
import { useMyChart } from "./useMyChart";

const GLYPH: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };

/** One glance: Venus today, your Venus, the Moon and the colours to wear. Refreshes every half hour. */
type Now = { venus: Sign; degree: number; moon: { sign: Sign; step: number; angle: number } };
export function WidgetView({ at, ...made }: Now & { at?: string }) {
  const { venus, degree, moon } = useLiveSky<Now>(made, at, (m, now) => { const s = m.skyNow(now), v = m.venusNow(now); return { venus: v.sign, degree: v.degree, moon: { sign: s.planets.find((p) => p.body === "Moon")!.sign, step: s.moon.step, angle: s.moon.angle } }; });
  const t = useTranslations("HovApp.homeWidget");
  const tin = useTranslations("SignsIn");
  const tst = useTranslations("Style");
  const ta = useTranslations("Astrology");
  const tl = useTranslations("LunarShop");
  const fmt = useFormatter();
  const on = useFeature("homeWidget");
  const { chart } = useMyChart();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => window.location.reload(), 30 * 60_000);
    return () => clearInterval(id);
  }, []);
  const mine = (chart?.venus.sign ?? null) as Sign | null;
  const sign = mine ?? venus;
  const sd = shopDay(moon.step, moon.sign);
  const phases = ta.raw("phases") as string[];
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.45),rgb(var(--app-deep)/.75))] p-6 text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{now ? fmt.dateTime(now, { weekday: "long", day: "numeric", month: "long" }) : " "}</p>
        <p className="mt-4 font-display text-[5.5rem] leading-none text-[color:var(--app-glow)] [text-shadow:0_0_40px_rgb(var(--app-halo)/.6)]">{GLYPH[sign]}︎</p>
        <p className="mt-2 text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/60 uppercase">{mine ? t("yours") : t("sky")}</p>
        <h1 className="mt-1 font-display text-4xl leading-tight">{tin(sign)}</h1>
        <p className="mt-1 text-sm text-[color:var(--app-ink)]/70">{tst(`${sign}.archetype`)}</p>
        <div className="mt-4 flex justify-center gap-2">{COLOURS[sign].map((h) => <span key={h} className="h-8 w-8 rounded-full border border-white/25" style={{ background: h }} />)}</div>
      </section>
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-center">
          <p className="text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/55 uppercase">{t("venusSky")}</p>
          <p className="mt-2 font-display text-2xl leading-none">{GLYPH[venus]}︎</p>
          <p className="mt-1 text-xs">{tin(venus)} {degree}°</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-center">
          <p className="text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/55 uppercase">{t("moon")}</p>
          <MoonGlyph angle={moon.angle} className="mx-auto mt-2 h-7 w-7 text-white" />
          <p className="mt-1 text-xs">{phases[moon.step]}</p>
        </div>
      </section>
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/55 uppercase">{t("wear")}</p>
        <p className="mt-1 text-sm leading-relaxed">{tst(`${sign}.signature`)}</p>
        <p className="mt-2 text-[11px] text-[color:var(--app-ink)]/60">{tl(`kind.${sd.kind}.title`)} · {"★".repeat(sd.score)}</p>
      </section>
      {on && (
        <details className="rounded-3xl border border-white/10 p-4 text-sm">
          <summary className="cursor-pointer text-[11px] tracking-[0.16em] text-[color:var(--app-glow)] uppercase">{t("how.title")}</summary>
          <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[color:var(--app-ink)]/75">
            <li>{t("how.android")}</li>
            <li>{t("how.ios")}</li>
            <li className="text-[11px] text-[color:var(--app-ink)]/55">{t("how.note")}</li>
          </ul>
        </details>
      )}
      <Link href="/hovapp" className="flex h-11 items-center justify-center rounded-full border border-white/20 text-[11px] tracking-[0.16em] uppercase">{t("open")} →</Link>
    </div>
  );
}
