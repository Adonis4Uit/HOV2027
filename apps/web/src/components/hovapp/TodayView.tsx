"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { Link } from "@/i18n/navigation";
import { personalCycles } from "@/lib/numerology";
import { PALETTES } from "@/lib/style";
import { BirthSetup } from "./BirthSetup";
import { DailyCard } from "./DailyCard";
import { useMyChart } from "./useMyChart";
import { VenusOrb } from "./VenusOrb";

export type TodaySky = {
  moon: { sign: Sign; angle: number; illumination: number; step: number };
  venus: { sign: Sign; degree: number; retro: boolean; next: { date: string; sign: Sign } | null };
  events: { kind: string; date: string; body?: string; sign?: Sign }[];
};
const ASPECT = ["same", "quiet", "sextile", "square", "trine", "quiet", "opposition"] as const;
const BODY_ICON: Record<string, IconName> = { Sun: "sun", Moon: "moon", Venus: "venus", Mercury: "star", Mars: "star" };

/** Today in the app: Venus in the sky, your sky, the card of the day, what to wear and what comes next. */
export function TodayView({ sky }: { sky: TodaySky }) {
  const t = useTranslations("HovApp.today");
  const ts = useTranslations("Signs");
  const tin = useTranslations("SignsIn");
  const ty = useTranslations("YourDay");
  const ta = useTranslations("Astrology");
  const tm = useTranslations("MoonCal");
  const te = useTranslations("Shop.element");
  const tb = useTranslations("Astrology.bodies");
  const tw = useTranslations("WeekAhead");
  const fmt = useFormatter();
  const { profile } = useAuth();
  const { chart, birth } = useMyChart();
  const [hour, setHour] = useState(12);
  useEffect(() => setHour(new Date().getHours()), []);
  const name = (profile?.full_name ?? "").split(" ")[0];
  const greet = hour < 5 ? "night" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const myVenus = chart?.venus.sign ?? null;
  const dist = myVenus ? (SIGNS.indexOf(sky.moon.sign) - SIGNS.indexOf(myVenus) + 12) % 12 : 0;
  const aspect = ASPECT[Math.min(dist, 12 - dist)]!;
  const day = birth.date ? personalCycles(birth.date).day : null;
  const phases = ta.raw("phases") as string[];
  const tips = tm.raw("phaseTips") as string[];
  const days = sky.venus.next ? Math.max(1, Math.round((Date.parse(sky.venus.next.date) - Date.now()) / 86_400_000)) : null;
  return (
    <div className="space-y-6">
      {/* Venus in the sky now */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgba(122,30,78,.35),rgba(20,10,26,.6))] p-6 pt-8 text-center">
        <p className="text-[11px] tracking-[0.3em] text-[#EDE6DA]/60 uppercase">{t(`greet.${greet}`)}{name ? `, ${name}` : ""}</p>
        <p className="mt-1 font-display text-3xl">{fmt.dateTime(new Date(), { weekday: "long", day: "numeric", month: "long" })}</p>
        <VenusOrb className="mx-auto my-10 w-36 sm:w-44" />
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("venusNow")}</p>
        <p className="mt-2 font-display text-4xl leading-none">{tin(sky.venus.sign)} <span className="text-2xl text-[#EDE6DA]/60">{sky.venus.degree}°</span></p>
        {sky.venus.retro && <p className="mt-2 text-xs text-[#E7B6D9]">℞ {t("retro")}</p>}
        {sky.venus.next && days !== null && (
          <p className="mt-3 text-sm text-[#EDE6DA]/70">{t("nextSign", { sign: tin(sky.venus.next.sign), n: days })}</p>
        )}
        <Link href="/hovapp/venus" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-[10px] tracking-[0.22em] uppercase hover:border-[#C9A46A]">{t("openVenus")} →</Link>
      </section>

      {/* Your sky today */}
      {!birth.date ? (
        <BirthSetup />
      ) : (
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
          <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("yourSky")}</p>
          {chart ? (
            <>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {([["venus", chart.venus], ["sun", chart.sun], ["moon", chart.moon]] as const).map(([k, p]) => (
                  <div key={k} className="rounded-2xl border border-white/10 bg-black/20 p-3 text-center">
                    <Icon name={ZODIAC_ICONS[p.sign]} className="mx-auto h-6 w-6 text-[#FFE2A8]" />
                    <p className="mt-2 text-[9px] tracking-[0.2em] text-[#EDE6DA]/50 uppercase">{t(`pos.${k}`)}</p>
                    <p className="truncate font-display text-base leading-tight">{ts(p.sign)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-start gap-4 border-t border-white/10 pt-5">
                <MoonGlyph angle={sky.moon.angle} className="h-12 w-12 shrink-0" />
                <div>
                  <p className="text-[10px] tracking-[0.2em] text-[#EDE6DA]/50 uppercase">{ty("moonIn", { sign: tin(sky.moon.sign) })} · {phases[sky.moon.step]}</p>
                  <p className="mt-1 font-display text-xl">{ty(`aspect.${aspect}.title`)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#EDE6DA]/70">{ty(`aspect.${aspect}.text`)}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-4 h-24 animate-pulse rounded-2xl bg-white/5" />
          )}
          {day !== null && (
            <div className="mt-5 flex items-center gap-4 border-t border-white/10 pt-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#C9A46A]/60 font-display text-2xl text-[#FFE2A8]">{day}</span>
              <div>
                <p className="text-[10px] tracking-[0.2em] text-[#EDE6DA]/50 uppercase">{ty("personalDay")}</p>
                <p className="font-display text-xl">{ty(`day.${day}`)}</p>
              </div>
            </div>
          )}
        </section>
      )}

      <DailyCard seed={birth.date || "guest"} />

      {/* What to wear */}
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("wear")}</p>
        <p className="mt-2 font-display text-2xl leading-snug">{tips[sky.moon.step]}</p>
        <p className="mt-2 text-sm text-[#EDE6DA]/65">{t("wearLead", { element: te(ELEMENT_OF[sky.moon.sign]).toLowerCase(), sign: tin(sky.moon.sign) })}</p>
        {myVenus && (
          <div className="mt-5 flex items-center gap-3">
            {PALETTES[myVenus].map((c) => <span key={c} className="h-10 w-10 rounded-full ring-1 ring-white/20 shadow-[0_6px_20px_-6px_rgba(0,0,0,.8)]" style={{ background: c }} />)}
            <span className="text-xs text-[#EDE6DA]/60">{t("yourColours", { sign: tin(myVenus) })}</span>
          </div>
        )}
      </section>

      {/* Next in the sky */}
      {sky.events.length > 0 && (
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
          <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("next")}</p>
          <ul className="mt-4 space-y-3">
            {sky.events.slice(0, 4).map((e) => (
              <li key={`${e.kind}-${e.date}`} className="flex items-center gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#FFE2A8]">
                  {e.kind === "ingress" ? <Icon name={BODY_ICON[e.body ?? ""] ?? "star"} className="h-4 w-4" /> : <Icon name="moon" className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm">{e.kind === "ingress" ? tw("ingress", { body: tb(e.body as "Venus"), sign: tin(e.sign!) }) : `${tw(e.kind as "new")} · ${tw("inSign", { sign: tin(e.sign!) })}`}</span>
                  <span className="block font-mono text-[10px] text-[#EDE6DA]/50">{fmt.dateTime(new Date(e.date), { weekday: "short", day: "numeric", month: "short" })}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Tools */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {([["/hovapp/oracle#tarot", "tarot", "tarot"], ["/hovapp/oracle#matrix", "matrix", "matrix"], ["/hovapp/oracle#numbers", "numbers", "numerology"], ["/hovapp/venus", "compat", "heart"], ["/hovapp/scanner", "scanner", "eye"], ["/hovapp/me#readings", "readings", "reading"]] as [string, string, IconName][]).map(([href, k, icon], i) => (
          <Link key={k} href={href} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-all duration-500 hover:-translate-y-0.5 hover:border-[#C9A46A]/60" style={{ animation: `hov-app-in .6s ${i * 60}ms both` }}>
            <span aria-hidden className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(214,110,180,.35),transparent_65%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            <Icon name={icon} className="h-6 w-6 text-[#FFE2A8]" />
            <p className="mt-3 font-display text-lg leading-tight">{t(`tools.${k}.title`)}</p>
            <p className="mt-1 text-[11px] text-[#EDE6DA]/55">{t(`tools.${k}.text`)}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
