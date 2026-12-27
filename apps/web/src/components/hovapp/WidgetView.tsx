"use client";
import { CardName } from "@/components/matrix/CardName";
import type { Sign } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { dayCard, dayKey } from "@/lib/day-card";
import { homeWidget, nativeShell } from "@/lib/native";
import { useLiveSky } from "@/lib/offline/live";
import { COLOURS } from "@/lib/style";
import { pickLang } from "@/lib/tarot";
import { useMyChart } from "./useMyChart";

type Now = { venus: Sign; degree: number; moon: { sign: Sign; step: number; angle: number } };
const LINE = "border-t border-white/15";

/** One glance (HOV APP › My Venus today): the card, the Moon and Venus of the day, what to wear, and how to keep them on the phone's screen. */
export function WidgetView({ at, ...made }: Now & { at?: string }) {
  const { venus, degree, moon } = useLiveSky<Now>(made, at, (m, now) => { const s = m.skyNow(now), v = m.venusNow(now); return { venus: v.sign, degree: v.degree, moon: { sign: s.planets.find((p) => p.body === "Moon")!.sign, step: s.moon.step, angle: s.moon.angle } }; });
  const t = useTranslations("HovApp.homeWidget"), tin = useTranslations("SignsIn"), tst = useTranslations("Style"), ta = useTranslations("Astrology");
  const fmt = useFormatter(), lang = pickLang(useLocale()), on = useFeature("homeWidget"), birth = useBirth(), { chart, ready } = useMyChart(), { arcana } = useOracle();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => window.location.reload(), 30 * 60_000);
    return () => clearInterval(id);
  }, []);
  const mine = (chart?.venus.sign ?? null) as Sign | null, sign = mine ?? venus;
  const a = now && birth.ready ? arcana.find((x) => x.n === dayCard(dayKey(now), birth.date || "guest")) : undefined;
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <p className="min-h-6 text-[17px] text-[color:var(--app-gold)] first-letter:uppercase">{now ? fmt.dateTime(now, { weekday: "long", day: "numeric", month: "long" }) : " "}</p>
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-[1.15fr_1fr]">
        <section>
          <h1 className="font-display text-[2rem] leading-tight">{t("cardT")}</h1>
          <div className="mt-4 grid grid-cols-[132px_1fr] items-center gap-5 sm:grid-cols-[170px_1fr]">
            <div className="relative aspect-[2/3] overflow-hidden rounded-[12px] border border-[color:var(--app-gold)]/50 bg-white/[0.04]">{a && <CardImage src={a.image} alt={a.full[lang]} sizes="170px" />}</div>
            <div className="min-w-0">
              {a && <><h2 className="font-display text-[1.7rem] leading-tight text-[color:var(--app-glow)]"><CardName t={a.full[lang]} /></h2><p className="mt-2 text-[16px] leading-relaxed text-[color:var(--app-ink)]/80">{a.style[lang]}</p></>}
            </div>
          </div>
        </section>
        <section className={`${LINE} pt-6 md:border-t-0 md:pt-0`}>
          <h2 className="font-display text-[2rem] leading-tight">{t("moonT")}</h2>
          <div className="mt-4 flex items-center gap-5">
            <MoonGlyph angle={moon.angle} className="h-24 w-24 shrink-0 text-white" />
            <div className="min-w-0"><p className="font-display text-[1.6rem] leading-tight">{t("moonIn", { sign: tin(moon.sign) })}</p><p className="mt-1 text-[16px] text-[color:var(--app-ink)]/75">{(ta.raw("phases") as string[])[moon.step]}</p></div>
          </div>
          <div className={`${LINE} mt-6 flex items-center gap-4 pt-5`}>
            <SignGlyph sign={venus} className="text-[2rem] text-[color:var(--app-glow)]" />
            <p className="text-[17px]">{t("venusT")}<span className="block text-[color:var(--app-ink)]/75">{tin(venus)}, {degree}°</span></p>
          </div>
        </section>
      </div>
      <section className={`${LINE} pt-6`} data-sign-wait={ready ? undefined : ""}>
        <h2 className="font-display text-[1.7rem] leading-tight">{t("wear")}</h2>
        <p className="mt-1 text-[16px] text-[color:var(--app-ink)]/75">{mine ? t("yours") : t("sky")}: {tin(sign)}</p>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed">{tst(`${sign}.signature`)}</p>
        <div className="mt-4 flex gap-2.5">{COLOURS[sign].map((h) => <span key={h} className="h-10 w-10 rounded-full border border-white/25" style={{ background: h }} />)}</div>
      </section>
      {on && <OnScreen />}
      <Link href="/hovapp" className="inline-flex min-h-13 items-center justify-center rounded-full border border-white/30 px-7 text-[17px]">{t("open")}</Link>
    </div>
  );
}

/** The tiles of the phone's screen: buttons inside the Android app, plain words everywhere else. */
function OnScreen() {
  const t = useTranslations("HovApp.homeWidget");
  const [way, setWay] = useState<"" | "app" | "old" | "web">(""), [has, setHas] = useState({ pin: false, day: 0, moon: 0 });
  useEffect(() => {
    const w = homeWidget();
    if (!w) return setWay(nativeShell() === "android" ? "old" : "web");
    setWay("app");
    const look = () => void w.state().then(setHas, () => undefined), seen = () => { if (document.visibilityState === "visible") look(); };
    look();
    document.addEventListener("visibilitychange", seen); window.addEventListener("focus", look);
    return () => { document.removeEventListener("visibilitychange", seen); window.removeEventListener("focus", look); };
  }, []);
  return (
    <section className={`${LINE} min-h-40 pt-6`}>
      <h2 className="font-display text-[1.7rem] leading-tight">{t("home")}</h2>
      {way === "app" && (
        <>
          <p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-[color:var(--app-ink)]/85">{t("homeX")}</p>
          {has.pin ? (
            <div className="mt-5 flex flex-wrap gap-3">{(["day", "moon"] as const).map((k) => (
              <button key={k} type="button" onClick={() => void homeWidget()?.pin({ kind: k }).catch(() => setHas((x) => ({ ...x, pin: false })))} className="min-h-14 rounded-full bg-[#C9A46A] px-7 py-2 text-[17px] text-[#1A1210]">{t(k === "day" ? "pinDay" : "pinMoon")}{has[k] > 0 && <span className="block text-[14px] opacity-75">{t("on")}</span>}</button>
            ))}</div>
          ) : <p className="mt-3 text-[17px] leading-relaxed">{t("hold")}</p>}
        </>
      )}
      {way === "old" && <p className="mt-2 text-[17px] leading-relaxed">{t("old")}</p>}
      {way === "web" && (
        <dl className="mt-3 grid gap-x-10 gap-y-4 md:grid-cols-3">{(["get", "ios", "other"] as const).map((k) => <div key={k}><dt className="text-[17px] text-[color:var(--app-gold)]">{t(k)}</dt><dd className="mt-1 text-[16px] leading-relaxed text-[color:var(--app-ink)]/85">{t(`${k}X`)}</dd></div>)}</dl>
      )}
    </section>
  );
}
