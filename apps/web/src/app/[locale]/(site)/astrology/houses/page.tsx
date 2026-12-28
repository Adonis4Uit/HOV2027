import { pageMeta } from "@/lib/page-meta";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseRooms } from "@/components/astrology/HouseRooms";
import { HouseWheel } from "@/components/astrology/HouseWheel";
import { SignPicker } from "@/components/astrology/SignPicker";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { HOUSES, isSign, naturalSign, signOfHouse, visitors } from "@/lib/houses";
import { signNames } from "@/lib/i18n-helpers";
import { BODY, COLOURS, GLYPH, PLANETS, type PlanetSlug } from "@/lib/planets";
import { PALETTES } from "@/lib/style";
import { getSession } from "@/lib/supabase/server";
import type { Sign } from "@hov/astro/zodiac";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Houses" });
  return pageMeta(`${t("kicker")} · House of Venus`, t("lead"), locale);
}

/** The twelve houses: an interactive wheel; with a sign chosen (or the one of the profile) each house shows who is passing now. */
export default async function HousesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ sign?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("houses");
  if (!settings.plus.tools.houses) notFound();
  const { sign: q } = await searchParams;
  const [t, { signs, signsIn }, { profile }] = await Promise.all([getTranslations("Houses"), signNames(), getSession()]);
  const chart = (profile?.chart ?? null) as Record<string, { sign: string } | null> | null;
  const fromProfile = (chart?.ascendant?.sign ?? chart?.sun?.sign ?? null) as Sign | null;
  const sign: Sign | null = isSign(q) ? q : fromProfile;
  const qs = sign ? `?sign=${sign}` : "";
  // The house with twelve rooms: whole-sign houses from the chosen sign; the planets of the birth chart when the rooms are the visitor's own.
  const [tr, tb] = await Promise.all([getTranslations("HouseRooms"), getTranslations("Astrology.bodies")]);
  const asc = (chart?.ascendant?.sign ?? null) as Sign | null;
  const who = (slugs: PlanetSlug[]) => slugs.map((p) => ({ glyph: GLYPH[p], name: tb(BODY[p]), colour: COLOURS[p][p === "saturn" ? 1 : 0] }));
  const rooms = HOUSES.map((n) => {
    const s = sign ? signOfHouse(sign, n) : naturalSign(n);
    return { n, name: t(`h.${n}.name` as "h.1.name"), tag: t(`h.${n}.tag` as "h.1.tag"), sign: signs[s] ?? s, colour: PALETTES[s][1], mine: asc && asc === sign ? who(PLANETS.filter((p) => chart?.[p]?.sign === s)) : [], now: who(visitors(s).map((x) => x.slug)) };
  });
  return (
    <div>
      <InnerHead pic="tile.twelve"
        up={["astrology"]}
        kicker={t("kicker")}
        title={t("title")}
        lead={t("lead")}
        glow={{ light: "radial-gradient(50% 60% at 75% 40%, rgba(198,161,91,.2), transparent 70%)" }}
        asideWidth="minmax(0,520px)"
        aside={settings.features.houseWheel === false ? undefined :
          <div className="flex flex-col items-center">
            <HouseWheel sign={sign} label={(n) => t("house", { n })} q={qs} />
            <p className="mt-3 text-xs text-white/50">{t("wheelHint")}</p>
          </div>
        }
      >
        <p className="mb-3 text-[11px] tracking-[0.19em] text-white/50 uppercase">{t("forSign")}</p>
        <SignPicker base="/astrology/houses" sign={sign} signs={signs} dark />
      </InnerHead>
      {settings.features.houseRooms !== false && (
        <section id="rooms" className="mx-auto mt-12 max-w-[1440px] scroll-mt-28 hov-x">
          <HouseRooms key={sign ?? "none"} rooms={rooms} q={qs} labels={{ title: tr("title"), lead: tr("lead"), hint: tr("hint"), mine: tr("mine"), now: tr("now"), house: tr("house"), empty: tr("empty"), open: tr("open") }} />
        </section>
      )}
      <ul className="mx-auto mt-12 grid max-w-[1440px] gap-4 hov-x sm:grid-cols-2 lg:grid-cols-3">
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
                <span className="mt-auto pt-4 text-[11px] tracking-[0.18em] uppercase group-hover:text-gold">{t("open")} →</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {sign && <p className="mx-auto mt-6 max-w-[1440px] hov-x text-xs text-muted">{t("yourHouse", { n: 1, sign: signsIn[sign] })}</p>}
      <NextPages page="houses" here="/astrology/houses" />
    </div>
  );
}
