import { pageMeta } from "@/lib/page-meta";
import type { Sign } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MoonIndex } from "@/components/cycles/MoonIndex";
import { HubTiles } from "@/components/ui/HubTiles";
import { PageTitle } from "@/components/ui/InnerHead";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { isSign } from "@/lib/houses";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { localTraits } from "@/lib/venus-traits-server";

type P = { params: Promise<{ locale: string; sign: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, sign } = await params;
  if (!isSign(sign)) return {};
  const [t, si] = await Promise.all([getTranslations({ locale, namespace: "MoonIn" }), getTranslations({ locale, namespace: "SignsIn" })]);
  return pageMeta(`${t("ofSign", { sign: si(sign) })} · House of Venus`, t(`signs.${sign}.calm`), locale);
}

/** One Moon: home, clothes, sleep and what helps on a bad day (idea 13). */
export default async function MoonSignPage({ params }: P) {
  const { locale, sign: q } = await params;
  setRequestLocale(locale);
  const s = await getSettings("moon-sign");
  if (!isSign(q)) notFound();
  const sign: Sign = q;
  if (!s.sections.astrology || !pageOn(`/astrology/moon/${sign}`, s.features, s.placeOff)) notFound();
  const [t, { signsIn }] = await Promise.all([getTranslations("MoonIn"), signNames()]);
  const colours = localTraits(s.venusTraits, sign, locale).colours.filter((c) => !c.img && !c.fx);
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <div>
          <PageTitle up={["astrology", { href: "/astrology/moon", label: t("title") }]} title={t("ofSign", { sign: signsIn[sign] })} />
          <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-16"><SignGlyph sign={sign} variant="line" className="h-28 w-28 text-gold md:h-52 md:w-52" /><p className="font-display text-[clamp(1.6rem,4vw,2.4rem)] leading-snug">{t(`signs.${sign}.calm`)}</p></div>
          {!!colours.length && <div className="mt-10"><p className="text-[16px] opacity-75">{t("colours")}</p><ul className="mt-3 flex h-24 overflow-hidden rounded-[18px]">{colours.map((c) => <li key={`${c.hex}${c.name}`} className="flex-1" style={{ background: c.hex }} title={c.name}><span className="sr-only">{c.name}</span></li>)}</ul><p className="mt-2.5 text-[15px] opacity-75">{colours.map((c) => c.name).join(" · ")}</p></div>}
        </div>
        <dl className="grid gap-x-14 md:grid-cols-2">{(["home", "wear", "night", "storm", "gift"] as const).map((k) => <div key={k} className="border-t border-hairline py-7"><dt className="font-display text-2xl leading-tight">{t(k)}</dt><dd className="mt-2 text-[17.5px] leading-relaxed opacity-85">{t(`signs.${sign}.${k}`)}</dd></div>)}</dl>
        <MoonIndex signsIn={signsIn} here={sign} />
      </div>
      <HubTiles hub="sky" here="/astrology/moon" />
    </>
  );
}
