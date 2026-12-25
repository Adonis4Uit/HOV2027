import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import Image from "next/image";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { HoroThree } from "@/components/cycles/HoroThree";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { houseOf } from "@/lib/horoscope";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import { getSession } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Horoscope" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** The monthly horoscope: the twelve signs, each with the theme the Sun of the month lights for it. */
export default async function HoroscopePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.horoscope) notFound();
  const now = new Date();
  const sky = { year: now.getUTCFullYear(), month: now.getUTCMonth() };
  const [t, { signs }, ui, { emblems }, fmt, { profile }] = await Promise.all([getTranslations("Horoscope"), signNames(), getUiMedia(), getSiteImages(), getFormatter(), getSession()]);
  // The Sun's sign in the middle of the month: the house it lights for each sign.
  const midSun = toZodiac(eclipticLongitude("Sun", new Date(Date.UTC(sky.year, sky.month, 15)))).sign;
  const chart = (profile?.chart ?? null) as Record<string, { sign: string } | null> | null;
  const mine = (chart?.sun?.sign ?? null) as Sign | null;
  const monthName = fmt.dateTime(new Date(Date.UTC(sky.year, sky.month, 15)), { month: "long", year: "numeric" });
  return (
    <>
      <PageHero image={ui["lab.horoscope"]!} kicker={`${t("kicker")} · ${monthName}`} title1={t("title1")} title2={t("title2")} lead={t("lead")}>
        {mine && (
          <Link href={`/horoscope/${mine}`} className="inline-flex min-h-12 items-center gap-3 bg-[#F3ECE0] px-6 text-[11px] tracking-[0.22em] text-[#0C0B0D] uppercase transition-colors hover:bg-gold">
            <Icon name={ZODIAC_ICONS[mine]} className="h-4 w-4" /> {t("mine")} · {signs[mine]}
          </Link>
        )}
      </PageHero>
      <div className="mx-auto max-w-[1440px] hov-x py-14 md:py-20">
        <HoroThree signs={signs} className="mb-16 md:mb-24" />
        <div className="max-w-2xl">
          <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{monthName}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.2rem)] leading-[0.98]">{t("pick")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">{t("hint")}</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {SIGNS.map((s, i) => {
            const em = emblems[s];
            const n = houseOf(s, midSun);
            return (
              <li key={s} className="hov-rise" style={{ animationDelay: `${Math.min(i, 11) * 40}ms` }}>
                <Link href={`/horoscope/${s}`} className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-[#0F0C16] text-[#F3ECE0] transition duration-500 hover:-translate-y-1 hover:border-gold ${mine === s ? "border-gold" : "border-hairline"}`}>
                  <span className="relative block aspect-square overflow-hidden">
                    {em ? <Image src={em} alt="" fill sizes="(min-width:1280px) 16vw, (min-width:640px) 33vw, 50vw" className="object-cover opacity-90 transition-transform duration-700 group-hover:scale-105" /> : <Icon name={ZODIAC_ICONS[s]} className="absolute inset-0 m-auto h-12 w-12 text-gold" />}
                    {mine === s && <span className="absolute top-2 left-2 rounded-full bg-gold px-2.5 py-1 text-[11px] tracking-[0.11em] text-[#0C0B0D] uppercase">{t("mine")}</span>}
                  </span>
                  <span className="flex flex-1 flex-col p-4">
                    <span className="flex items-center gap-2 font-display text-xl leading-tight"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 shrink-0 text-gold" /> <span className="min-w-0 truncate">{signs[s]}</span></span>
                    <span className="mt-2 line-clamp-3 text-[12px] leading-snug text-white/65">{t("house", { n, theme: t(`houses.${n}` as "houses.1") })}</span>
                    <span className="mt-auto pt-3 text-[11px] tracking-[0.18em] text-gold uppercase">{t("cardLead")} →</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-10 max-w-2xl text-xs leading-relaxed text-muted">{t("note")}</p>
      </div>
      <HubTiles hub="sky" here={"/horoscope"} />
    </>
  );
}
