"use client";
import { CardName } from "@/components/matrix/CardName";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { useOracle } from "@/components/matrix/OracleProvider";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { Link } from "@/i18n/navigation";
import { natalChart } from "@/lib/offline/chart";
import { cn } from "@/lib/cn";
import { personalCycles, yearArcanum } from "@/lib/numerology";
import { solarReturn } from "@/lib/sky";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { Gated } from "../Gate";
import { DeepReading } from "../DeepReading";
import { useMyChart } from "../useMyChart";

type Pos = { sign: Sign; degree: number; longitude: number };
type RChart = { sun: Pos; moon: Pos; venus: Pos; ascendant: Pos | null };

/** The solar return: the exact minute your new year starts, and the sky of that minute for your style. */
export function SolarReturn() {
  const t = useTranslations("Extras.solar");
  const tSign = useTranslations("Signs");
  const locale = useLocale();
  const lang = pickLang(locale);
  const on = useFeature("solarReturn");
  const { chart, loading, birth } = useMyChart();
  const { arcanum } = useOracle();
  const [which, setWhich] = useState<0 | 1>(0);
  const [rc, setRc] = useState<RChart | null>(null);
  const info = useMemo(() => {
    const lon = chart?.sun?.longitude;
    if (!birth.date || typeof lon !== "number") return null;
    const [, m, d] = birth.date.split("-").map(Number) as [number, number, number];
    const now = new Date();
    const bday = new Date(now.getFullYear() + which, m - 1, d);
    if (which === 0 && bday.getTime() < now.getTime() - 86_400_000 * 60) bday.setFullYear(bday.getFullYear() + 1);
    const ret = solarReturn(lon, new Date(bday.getTime() - 86_400_000 * 3));
    return { ret, year: bday.getFullYear(), py: personalCycles(birth.date, bday).year, card: yearArcanum(birth.date, bday.getFullYear()) };
  }, [chart, birth.date, which]);
  // Only primitive keys: birth.city is a new object on every render, and with it as a dependency the chart was
  // cleared and fetched again in a loop (the page flashed between the placeholder and the result).
  const retMs = info?.ret.getTime() ?? 0;
  const cityId = birth.city?.id ?? null;
  useEffect(() => {
    if (!info) return setRc(null);
    const tz = birth.city?.timeZone ?? "Europe/Warsaw";
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(info.ret).map((p) => [p.type, p.value]));
    const date = `${parts.year}-${parts.month}-${parts.day}`;
    const time = `${parts.hour}:${parts.minute}`;
    const body = birth.city ? { date, time, cityId: birth.city.id } : { date };
    let off = false;
    natalChart(body)
      .then((d) => { if (d.chart && !off) setRc(d.chart as never); })
      .catch(() => {});
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retMs, cityId]);
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (loading) return <div className="h-56 animate-pulse rounded-3xl bg-white/5" />;
  if (!info)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("noBirth")}</p>
        <Link href="/hovapp/me" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("addBirth")}</Link>
      </div>
    );
  const a = arcanum(info.card);
  const tz = birth.city?.timeZone ?? "Europe/Warsaw";
  return (
    <Gated kind="solarReturn" keyId={String(info.year)}>
      <div className="space-y-5" onClick={() => track("solarReturn")}>
        <div className="flex justify-center gap-2">
          {([0, 1] as const).map((w) => (
            <button key={w} type="button" onClick={() => setWhich(w)} className={cn("min-h-10 rounded-full border px-5 text-[11px] tracking-[0.16em] uppercase", which === w ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/15")}>{w === 0 ? t("thisYear") : t("nextYear")}</button>
          ))}
        </div>
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(110%_90%_at_50%_0%,rgba(242,210,139,.22),transparent_60%)] p-6 text-center">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("moment", { year: info.year })}</p>
          <p className="mt-3 font-display text-3xl leading-tight">{info.ret.toLocaleString(locale, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: tz })}</p>
          <p className="mt-2 text-xs opacity-70">{birth.city ? t("where", { city: birth.city.name }) : t("noCity")}</p>
        </section>
        <div className="grid gap-3 sm:grid-cols-3">
          {rc?.ascendant && (
            <section className="rounded-2xl border border-white/10 p-4">
              <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{t("ascTitle")}</p>
              <p className="mt-1 font-display text-2xl">{tSign(rc.ascendant.sign)}</p>
              <p className="mt-2 text-sm leading-relaxed opacity-80">{t(`asc.${rc.ascendant.sign}`)}</p>
            </section>
          )}
          {rc && (
            <section className="rounded-2xl border border-white/10 p-4">
              <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{t("moonTitle")}</p>
              <p className="mt-1 font-display text-2xl">{tSign(rc.moon.sign)}</p>
              <p className="mt-2 text-sm leading-relaxed opacity-80">{t(`moon.${ELEMENT_OF[rc.moon.sign]}`)}</p>
            </section>
          )}
          {rc && (
            <section className="rounded-2xl border border-white/10 p-4">
              <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{t("venusTitle")}</p>
              <p className="mt-1 font-display text-2xl">{tSign(rc.venus.sign)}</p>
              <p className="mt-2 text-sm leading-relaxed opacity-80">{t(`venus.${ELEMENT_OF[rc.venus.sign]}`)}</p>
            </section>
          )}
          {!rc && <div className="h-28 animate-pulse rounded-2xl bg-white/5 sm:col-span-3" />}
        </div>
        <section className="grid grid-cols-[110px_1fr] gap-4 rounded-3xl border border-white/10 p-5">
          <ArcanumCard a={a} lang={lang} sizes="110px" />
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{t("cardTitle")} · {t("py", { n: info.py })}</p>
            <p className="mt-1 font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p>
            <p className="mt-2 text-sm leading-relaxed opacity-80">{a.style[lang]}</p>
            <p className="mt-2 text-sm leading-relaxed opacity-80">{t(`pyText.${info.py > 9 ? 9 : info.py}`)}</p>
          </div>
        </section>
        {rc && (
          <DeepReading
            key={info.year}
            kind="solar"
            subject={t("moment", { year: info.year })}
            data={{ year: info.year, moment: info.ret.toISOString(), timeZone: tz, city: birth.city?.name ?? null, ascendant: rc.ascendant?.sign ?? null, sun: rc.sun?.sign ?? null, moon: rc.moon.sign, venus: rc.venus.sign, personalYear: info.py, yearCard: a.title.en }}
          />
        )}
      </div>
    </Gated>
  );
}
