import { pageMeta } from "@/lib/page-meta";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { VoidMoon } from "@/components/cycles/VoidMoon";
import { VenusYear } from "@/components/sky/VenusYear";
import { venusYear } from "@/lib/venus-year";
import { PALETTES } from "@/lib/style";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { BestDaysCalendar } from "@/components/astrology/BestDaysCalendar";
import { Link } from "@/i18n/navigation";
import { ACTS, bestDays, type Act } from "@/lib/best-days";
import { monthKey, parseMonth, shiftMonth } from "@/lib/horoscope";
import { signNames } from "@/lib/i18n-helpers";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "BestDays" });
  return pageMeta(`${t("kicker")} · House of Venus`, t("lead"), locale);
}

/** The calendar of the best days of a month: shopping, haircut, dates, new starts, tidying and rest. */
export default async function BestDaysPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ m?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings("calendar")).plus.tools.calendar) notFound();
  const { m } = await searchParams;
  const { year, month } = parseMonth(m);
  const [t, th, { signs, signsIn }, fmt] = await Promise.all([getTranslations("BestDays"), getTranslations("Horoscope"), signNames(), getFormatter()]);
  const days = bestDays(year, month);
  const tv = await getTranslations("VenusYear");
  const yearOn = (await getSettings("calendar")).features.venusYear !== false;
  const daysIn = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
  const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const now = new Date();
  const today = now.getUTCFullYear() === year && now.getUTCMonth() === month ? now.getUTCDate() : null;
  const prev = shiftMonth(year, month, -1), next = shiftMonth(year, month, 1);
  const pill = "inline-flex min-h-10 items-center rounded-full border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase hover:border-ink";
  const acts = Object.fromEntries(ACTS.map((a) => [a, t(`acts.${a}` as "acts.shop")])) as Record<Act, string>;
  const why = Object.fromEntries(ACTS.map((a) => [a, t(`why.${a}` as "why.shop")])) as Record<Act, string>;
  return (
    <>
      <InnerHead pic="calendar" up={["astrology"]} kicker={<>{t("kicker")} · {fmt.dateTime(new Date(Date.UTC(year, month, 15)), { month: "long", year: "numeric" })}</>} title={t("title")} lead={t("lead")}>
        <nav className="flex flex-wrap gap-2">
        <Link href={`/astrology/calendar?m=${monthKey(prev.year, prev.month)}`} className={pill}>← {th("prev")}</Link>
        {today === null && <Link href="/astrology/calendar" className={pill}>{th("now")}</Link>}
        <Link href={`/astrology/calendar?m=${monthKey(next.year, next.month)}`} className={pill}>{th("next")} →</Link>
        </nav>
      </InnerHead>
      <div className="hov-x mx-auto max-w-[1440px]">
      {yearOn && (
        <VenusYear
          className="mt-8" year={year} days={daysIn} today={now.getUTCFullYear() === year ? (now.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 : null}
          months={Array.from({ length: 12 }, (_, i) => fmt.dateTime(new Date(Date.UTC(year, i, 15)), { month: "short" }))}
          pearls={venusYear(year).map((x) => ({ day: x.day, date: fmt.dateTime(x.at, { day: "numeric", month: "long" }), kind: x.kind, sign: x.sign, text: x.kind === "sign" ? tv("enters", { sign: x.sign in signsIn ? (locale === "pl" ? signs[x.sign]! : signsIn[x.sign]!) : x.sign }) : tv(x.kind) }))}
          colours={Object.fromEntries(Object.entries(PALETTES).map(([k, v]) => [k, v[0]!]))}
          labels={{ title: `${tv("title")} ${year}`, lead: tv("lead"), prev: tv("prev"), next: tv("next"), today: tv("today"), hint: tv("hint"), kinds: { sign: tv("kSign"), rx: tv("kRx"), direct: tv("kDirect") } }}
        />
      )}
      <div className="mt-8">
        <BestDaysCalendar days={days} first={first} acts={ACTS} today={today} signs={signs} labels={{ all: t("all"), acts, why, week: t.raw("week") as string[], mercuryRx: t("mercuryRx"), venusRx: t("venusRx"), moonIn: t.raw("moonIn") as string, pickDay: t("pickDay"), nothing: t("nothing") }} />
      </div>
      <p className="mt-8 max-w-2xl text-xs leading-relaxed text-muted">{t("note")}</p>
      <VoidMoon signsIn={signsIn} className="mt-14" />
      </div>
      <NextPages page="calendar" here="/astrology/calendar" />
    </>
  );
}
