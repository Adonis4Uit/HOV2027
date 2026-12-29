"use client";
import { WeekStrip } from "@/components/account/WeekStrip";
import { PocketKeeper } from "@/components/mine/Pocket";
import { Say } from "@/components/mine/Voice";
import { lightImg } from "@/lib/light-img";
import { SiteBanner } from "./SiteBanner";
import { useFormatter, useTranslations } from "next-intl";
import { Fragment, useEffect, useState } from "react";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { AppTile } from "./AppTile";
import { useAppPic } from "./useAppPic";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { Link } from "@/i18n/navigation";
import { useLiveSky } from "@/lib/offline/live";
import { personalCycles } from "@/lib/numerology";
import { COLOURS } from "@/lib/style";
import { useFeature, useUiMedia } from "@/components/ui/SiteUi";
import { useAppConfig } from "./AppConfig";
import { BirthSetup } from "./BirthSetup";
import { DailyCard } from "./DailyCard";
import { useMyChart } from "./useMyChart";
import { VenusOrb } from "./VenusOrb";
import { VenusTodayWidget } from "./VenusTodayWidget";
import { PassportsBlock } from "./PassportsBlock";
import { TodayExtras, type TodayQuestion } from "./TodayExtras";
import { SinceLast } from "@/components/home/SinceLast";
import { AppExploreBlock } from "./AppExplore";
import type { AppHomeKey } from "@/lib/app-brand";

export type TodaySky = {
  moon: { sign: Sign; angle: number; illumination: number; step: number };
  venus: { sign: Sign; degree: number; retro: boolean; next: { date: string; sign: Sign } | null };
  events: { kind: string; date: string; body?: string; sign?: Sign }[];
  /** When it was calculated. */ at?: string;
};
const ASPECT = ["same", "quiet", "sextile", "square", "trine", "quiet", "opposition"] as const;
const BODY_ICON: Record<string, IconName> = { Sun: "sun", Moon: "moon", Venus: "venus", Mercury: "star", Mars: "star" };

/** Today in the app: Venus in the sky, your sky, the card of the day, what to wear and what comes next. */
export function TodayView({ sky: made, question, line }: { sky: TodaySky; question?: TodayQuestion; /** The sky in one line (C16). */ line?: { words: string; because: string } | null }) {
  const appPic = useAppPic();
  const sky = useLiveSky<TodaySky>(made, made.at, (m, now) => {
    const s = m.skyNow(now), v = m.venusNow(now), moon = s.planets.find((p) => p.body === "Moon")!;
    return {
      moon: { sign: moon.sign, angle: s.moon.angle, illumination: s.moon.illumination, step: s.moon.step },
      venus: { sign: v.sign, degree: v.degree, retro: v.retro, next: v.next ? { date: v.next.date, sign: v.next.sign } : null },
      events: m.weekAhead(now, 21).map((e) => ({ kind: e.kind, date: e.date, body: e.body, sign: e.sign })),
    };
  });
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
  const { homeBanner, brand } = useAppConfig();
  const imgScan = useUiMedia("app.self"), imgFit = useUiMedia("app.fitting");
  const [hour, setHour] = useState(12);
  // The date of the page, then the date of this moment (a page kept on the phone may be days old).
  const [now, setNow] = useState(() => new Date(made.at ?? Date.now()));
  useEffect(() => { const d = new Date(); setHour(d.getHours()); setNow(d); }, [sky]);
  const name = (profile?.full_name ?? "").split(" ")[0];
  const greet = hour < 5 ? "night" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const myVenus = chart?.venus.sign ?? null;
  const dist = myVenus ? (SIGNS.indexOf(sky.moon.sign) - SIGNS.indexOf(myVenus) + 12) % 12 : 0;
  const aspect = ASPECT[Math.min(dist, 12 - dist)]!;
  const day = birth.date ? personalCycles(birth.date).day : null;
  const phases = ta.raw("phases") as string[];
  const tips = tm.raw("phaseTips") as string[];
  const days = sky.venus.next ? Math.max(1, Math.round((Date.parse(sky.venus.next.date) - now.getTime()) / 86_400_000)) : null;
  const blocks: Record<AppHomeKey, React.ReactNode> = {
    venusNow: (
      <>
{/* Venus in the sky now */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.35),rgb(var(--app-deep)/.6))] p-6 pt-8 text-center">
        <p className="text-[11px] tracking-[0.3em] text-[color:var(--app-ink)]/60 uppercase">{t(`greet.${greet}`)}{name ? `, ${name}` : ""}</p>
        <p className="mt-1 font-display text-3xl">{fmt.dateTime(now, { weekday: "long", day: "numeric", month: "long" })}</p>
        <VenusOrb className="mx-auto my-10 w-36 sm:w-44" />
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("venusNow")}</p>
        <p className="mt-2 font-display text-4xl leading-none">{ts(sky.venus.sign)} <span className="text-2xl text-[color:var(--app-ink)]/60">{sky.venus.degree}°</span></p>
        {sky.venus.retro && <p className="mt-2 text-xs text-[color:var(--app-rose)]">℞ {t("retro")}</p>}
        {sky.venus.next && days !== null && (
          <p className="mt-3 text-sm text-[color:var(--app-ink)]/70">{t("nextSign", { sign: tin(sky.venus.next.sign), n: days })}</p>
        )}
        <Link href="/hovapp/venus" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-[11px] tracking-[0.18em] uppercase hover:border-[color:var(--app-gold)]">{t("openVenus")} →</Link>
      </section>
</>
    ),
    explore: <AppExploreBlock />,
    myVenus: <VenusTodayWidget venusSign={sky.venus.sign} moonSign={sky.moon.sign} />,
    banner: (
      <>
{/* The scanners and the fitting room, one tap from the first screen */}
      {homeBanner && (
        <section className="grid grid-cols-2 gap-3">
          {([["/hovapp/scanner", "scan", imgScan, true], ["/hovapp/fitting", "fit", imgFit, false]] as const).map(([href, k, img, scan], i) => (
            <Link key={k} href={href} className="group relative block min-h-[11.5rem] overflow-hidden rounded-[1.6rem] border border-white/10 bg-[color:var(--app-panel)] transition-transform duration-500 hover:-translate-y-0.5 hover:border-[color:var(--app-gold)]/60" style={{ animation: `hov-app-in .7s ${120 + i * 90}ms backwards` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img && <img {...lightImg(img, 256)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-85 transition-transform duration-[1400ms] ease-out group-hover:scale-[1.07]" />}
              <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--app-deep)/.15)_0%,rgb(var(--app-deep)/.55)_45%,rgb(var(--app-deep)/.96)_100%)]" />
              {scan && <span aria-hidden className="pointer-events-none absolute inset-x-0 h-16 animate-[hov-scanline_3.2s_ease-in-out_infinite] bg-[linear-gradient(180deg,transparent,rgb(var(--app-halo)/.35)_85%,var(--app-glow))] mix-blend-screen" />}
              <span className="relative flex h-full min-h-[11.5rem] flex-col justify-end p-4">
                <span className="self-start rounded-full border border-[color:var(--app-gold)]/60 bg-black/30 px-2 py-0.5 text-[10px] tracking-[0.11em] text-[color:var(--app-glow)] uppercase backdrop-blur">{t(`banner.${k}.badge`)}</span>
                <span className="mt-2 block font-display text-xl leading-[1.05]">{t(`banner.${k}.title`)}</span>
                <span className="mt-1 block text-[11px] leading-snug text-[color:var(--app-ink)]/70">{t(`banner.${k}.text`)}</span>
              </span>
            </Link>
          ))}
        </section>
      )}
</>
    ),
    yourSky: (
      <>
{/* Your sky today */}
      {!birth.date ? (
        <BirthSetup />
      ) : (
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("yourSky")}</p>
          {chart ? (
            <>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {([["venus", chart.venus], ["sun", chart.sun], ["moon", chart.moon]] as const).map(([k, p]) => (
                  <div key={k} className="rounded-2xl border border-white/10 bg-black/20 p-3 text-center">
                    <Icon name={ZODIAC_ICONS[p.sign]} className="mx-auto h-6 w-6 text-[color:var(--app-glow)]" />
                    <p className="mt-2 text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/50 uppercase">{t(`pos.${k}`)}</p>
                    <p className="truncate font-display text-base leading-tight">{ts(p.sign)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-start gap-4 border-t border-white/10 pt-5">
                <MoonGlyph angle={sky.moon.angle} className="h-12 w-12 shrink-0" />
                <div>
                  <p className="text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/50 uppercase">{ty("moonIn", { sign: tin(sky.moon.sign) })} · {phases[sky.moon.step]}</p>
                  <p className="mt-1 font-display text-xl">{ty(`aspect.${aspect}.title`)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[color:var(--app-ink)]/70"><Say k={`day.${aspect}`}>{ty(`aspect.${aspect}.text`)}</Say></p>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-4 h-24 animate-pulse rounded-2xl bg-white/5" />
          )}
          {day !== null && (
            <div className="mt-5 flex items-center gap-4 border-t border-white/10 pt-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[color:var(--app-gold)]/60 font-display text-2xl text-[color:var(--app-glow)]">{day}</span>
              <div>
                <p className="text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/50 uppercase">{ty("personalDay")}</p>
                <p className="font-display text-xl">{ty(`day.${day}`)}</p>
              </div>
            </div>
          )}
        </section>
      )}
</>
    ),
    week: <WeekStrip app />,
    card: <DailyCard seed={birth.date || "guest"} />,
    wear: (
      <>
{/* What to wear */}
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("wear")}</p>
        <p className="mt-2 font-display text-2xl leading-snug">{tips[sky.moon.step]}</p>
        <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("wearLead", { element: te(ELEMENT_OF[sky.moon.sign]).toLowerCase(), sign: tin(sky.moon.sign) })}</p>
        {myVenus && (
          <div className="mt-5 flex items-center gap-3">
            {COLOURS[myVenus].map((c) => <span key={c} className="h-10 w-10 shrink-0 rounded-full ring-1 ring-white/20 shadow-[0_6px_20px_-6px_rgba(0,0,0,.8)]" style={{ background: c }} />)}
            <span className="text-xs text-[color:var(--app-ink)]/60">{t("yourColours", { sign: tin(myVenus) })}</span>
          </div>
        )}
        <SosLink />
      </section>
</>
    ),
    passports: <PassportsBlock moonSign={sky.moon.sign} compact />,
    next: (
      <>
{/* Next in the sky */}
      {sky.events.length > 0 && (
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("next")}</p>
          <ul className="mt-4 space-y-3">
            {sky.events.slice(0, 4).map((e) => (
              <li key={`${e.kind}-${e.date}`} className="flex items-center gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-[color:var(--app-glow)]">
                  {e.kind === "ingress" ? <Icon name={BODY_ICON[e.body ?? ""] ?? "star"} className="h-4 w-4" /> : <Icon name="moon" className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm">{e.kind === "ingress" ? tw("ingress", { body: tb(e.body as "Venus"), sign: tin(e.sign!) }) : `${tw(e.kind as "new")} · ${tw("inSign", { sign: tin(e.sign!) })}`}</span>
                  <span className="block font-mono text-[11px] text-[color:var(--app-ink)]/50">{fmt.dateTime(new Date(e.date), { weekday: "short", day: "numeric", month: "short" })}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
</>
    ),
    tools: (
      <>
{/* Tools */}
      <section className="hov-app-tools grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {([["/hovapp/oracle#tarot", "tarot", "tarot"], ["/hovapp/oracle#matrix", "matrix", "matrix"], ["/hovapp/oracle#numbers", "numbers", "numerology"], ["/hovapp/venus", "compat", "heart"], ["/hovapp/scanner", "scanner", "eye"], ["/hovapp/me#readings", "readings", "reading"]] as [string, string, IconName][]).map(([href, k, icon], i) => (
          <AppTile key={k} href={href} icon={icon} title={t(`tools.${k}.title`)} text={t(`tools.${k}.text`)} pic={appPic(k)} style={{ animation: `hov-app-in .6s ${i * 60}ms backwards` }} />
        ))}
      </section>
</>
    ),
  };
  return (
    <div className="hov-app-cols space-y-6">
      <SinceLast app />
      <PocketKeeper />
      {line && <Link href="/hovapp/line" data-wide className="block px-1 py-3"><span className="text-[15px] text-[#E8CB8F]">{line.because}</span><span className="mt-1.5 block font-display text-[clamp(1.9rem,8.4vw,2.7rem)] leading-[1.06] text-balance">{line.words}</span></Link>}
      {brand.home.filter((b) => b.on).map((b) => <Fragment key={b.key}>{blocks[b.key]}</Fragment>)}
      <TodayExtras sky={sky} question={question} />
      <SiteBanner place="home" />
    </div>
  );
}

/** «I don't know what to wear»: the way to the SOS card, under the advice of the day. */
function SosLink() {
  const t = useTranslations("Sos");
  if (!useFeature("sosCard")) return null;
  return <Link href="/hovapp/sos" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-[color:var(--app-gold)]/60 px-5 text-[14px] text-[color:var(--app-glow)]"><span aria-hidden>✦</span>{t("title")} →</Link>;
}
