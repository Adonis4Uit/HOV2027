import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Scanner } from "@/components/tools/Scanner";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Scanner" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("heroLead"), locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.sections.scanner) notFound();
  const t = await getTranslations("Scanner");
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
      <PageHero page="scanner" image={heroImg.scanner} align="center" kicker={t("heroKicker")} title1={t("heroTitle1")} title2={t("heroTitle2")} lead={t("heroLead")} />
      <div className="pt-16">
        <Scanner data={data} names={signs} archetypes={archetypes} />
      </div>
      <NextPages page="scanner" here="/scanner" />
    </>
  );
}
