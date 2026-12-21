import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseWheel } from "@/components/astrology/HouseWheel";
import { SignPicker } from "@/components/astrology/SignPicker";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { HOUSES, isSign, naturalSign, signOfHouse, visitors } from "@/lib/houses";
import { signNames } from "@/lib/i18n-helpers";
import { GLYPH } from "@/lib/planets";
import { getSession } from "@/lib/supabase/server";
import type { Sign } from "@hov/astro/zodiac";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Houses" });
  return { title: `${t("kicker")} · House of Venus`, description: t("lead") };
}

/** The twelve houses: an interactive wheel; with a sign chosen (or the one of the profile) each house shows who is passing now. */
export default async function HousesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ sign?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).plus.tools.houses) notFound();
  const { sign: q } = await searchParams;
  const [t, ta, { signs, signsIn }, { profile }] = await Promise.all([getTranslations("Houses"), getTranslations("Astrology"), signNames(), getSession()]);
  const chart = (profile?.chart ?? null) as Record<string, { sign: string } | null> | null;
  const fromProfile = (chart?.ascendant?.sign ?? chart?.sun?.sign ?? null) as Sign | null;
  const sign: Sign | null = isSign(q) ? q : fromProfile;
  const qs = sign ? `?sign=${sign}` : "";
  return (
    <div className="pb-20">
      <section className="relative overflow-hidden bg-[#07060A] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(50% 60% at 75% 40%, rgba(198,161,91,.2), transparent 70%)" }} />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_minmax(0,520px)] lg:py-20">
          <div className="min-w-0">
            <Link href="/astrology" className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase hover:underline">← {ta("kicker")}</Link>
            <p className="mt-6 text-[11px] tracking-[0.32em] text-white/60 uppercase">{t("kicker")}</p>
            <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95]">{t("title")}</h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
            <p className="mt-7 mb-3 text-[10px] tracking-[0.24em] text-white/50 uppercase">{t("forSign")}</p>
            <SignPicker base="/astrology/houses" sign={sign} signs={signs} dark />
          </div>
          <div className="flex flex-col items-center">
            <HouseWheel sign={sign} label={(n) => t("house", { n })} q={qs} />
            <p className="mt-3 text-xs text-white/50">{t("wheelHint")}</p>
          </div>
        </div>
      </section>
      <ul className="mx-auto mt-12 grid max-w-[1440px] gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {HOUSES.map((n) => {
          const s = sign ? signOfHouse(sign, n) : naturalSign(n);
          const v = sign ? visitors(s) : [];
          return (
            <li key={n}>
              <Link href={`/astrology/houses/${n}${qs}`} className="group flex h-full flex-col rounded-[24px] border border-hairline p-6 transition hover:-translate-y-1 hover:border-gold">
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-5xl leading-none text-gold">{n}</span>
                  <span className="flex items-center gap-1.5 rounded-full border border-hairline px-2.5 py-1 text-[11px]"><Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5 text-gold" /> {signs[s]}</span>
                </span>
                <span className="mt-4 font-display text-2xl leading-tight">{t(`h.${n}.name` as "h.1.name")}</span>
                <span className="mt-1 text-sm text-muted">{t(`h.${n}.tag` as "h.1.tag")}</span>
                {sign && <span className="mt-4 text-[11px] text-muted">{v.length ? `${t("visitors")}: ${v.map((x) => GLYPH[x.slug]).join(" ")}` : "—"}</span>}
                <span className="mt-auto pt-4 text-[10px] tracking-[0.22em] uppercase group-hover:text-gold">{t("open")} →</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {sign && <p className="mx-auto mt-6 max-w-[1440px] px-4 text-xs text-muted sm:px-6">{t("yourHouse", { n: 1, sign: signsIn[sign] })}</p>}
    </div>
  );
}
