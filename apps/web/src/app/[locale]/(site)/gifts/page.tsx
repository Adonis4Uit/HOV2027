import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GiftFinder } from "@/components/tools/GiftFinder";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";
import { WaxSeal } from "@/components/play/WaxSeal";
import { VoucherBand } from "@/components/gifts/VoucherBand";
import { GiftReading } from "@/components/gifts/GiftReading";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Gifts" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("heroLead"), locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("gifts");
  // Shop off: only the gift of a reading stays (and the page goes when readings are off too).
  if (!settings.sections.gifts || (!settings.shopEnabled && settings.sections.readings === false)) notFound();
  const t = await getTranslations("Gifts");
  const tStyle = await getTranslations("Style");
  const { signs, signsIn } = await signNames();
  const fmt = priceFormatter(locale);
  const products = settings.shopEnabled ? await available(locale) : [];
  const data = {
    products,
    prices: Object.fromEntries(products.map((p) => [p.slug, fmt.format(p.price)])),
    was: Object.fromEntries(products.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)])),
    signsIn,
    labels: await productCardLabels(),
  };
  const archetypes = Object.fromEntries(SIGNS.map((s) => [s, tStyle(`${s}.archetype`)]));
  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero page="gifts" image={heroImg.gifts} align="center" kicker={t("heroKicker")} title1={t("heroTitle1")} title2={t("heroTitle2")} lead={t("heroLead")} />
      {settings.shopEnabled && (
        <div className="pt-16">
          <GiftFinder data={data} names={signs} archetypes={archetypes} />
        </div>
      )}
      {settings.shopEnabled && settings.features.cardVoucher !== false && <VoucherBand />}
      {settings.sections.readings !== false && <GiftReading />}
      {settings.features.waxSeal !== false && <section id="seal" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><WaxSeal /></section>}
      <NextPages page="gifts" here="/gifts" />
    </>
  );
}
