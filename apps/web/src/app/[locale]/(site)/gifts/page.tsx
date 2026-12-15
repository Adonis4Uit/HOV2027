import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GiftFinder } from "@/components/tools/GiftFinder";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Gifts" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("heroLead") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.sections.gifts) notFound();
  const t = await getTranslations("Gifts");
  const tStyle = await getTranslations("Style");
  const { signs, signsIn } = await signNames();
  const fmt = priceFormatter(locale);
  const products = settings.shopEnabled ? await available() : [];
  const data = {
    products,
    prices: Object.fromEntries(products.map((p) => [p.slug, fmt.format(p.price)])),
    was: Object.fromEntries(products.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)])),
    signsIn,
    labels: await productCardLabels(),
  };
  const archetypes = Object.fromEntries(SIGNS.map((s) => [s, tStyle(`${s}.archetype`)]));
  return (
    <>
      <header className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <CosmicBackdrop wheel="center" />
        <div className="relative mx-auto max-w-[1100px] px-6 pt-16 pb-20 text-center md:pt-24 md:pb-24">
          <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("heroKicker")}</p>
          <h1 className="mt-6 font-display text-[clamp(3rem,8vw,7rem)] leading-[0.9] tracking-[-0.03em]">
            <span className="hov-mask"><span>{t("heroTitle1")}</span></span>{" "}
            <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("heroTitle2")}</em></span>
          </h1>
          <p className="hov-rise mx-auto mt-8 max-w-2xl text-[16px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("heroLead")}</p>
        </div>
      </header>
      <div className="pt-16">
        <GiftFinder data={data} names={signs} archetypes={archetypes} />
      </div>
    </>
  );
}
