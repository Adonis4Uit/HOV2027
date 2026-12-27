import { pageMeta } from "@/lib/page-meta";
import { Price } from "@/components/shop/Price";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Sign } from "@hov/astro/zodiac";
import { ColourTry } from "@/components/shop/ColourTry";
import { available } from "@/lib/catalog";
import { productImage } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import { PALETTES } from "@/lib/style";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ColourTry" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** «Your colours from a photo» (idea 2): the colour season from skin and hair, and the pieces in its palette. */
export default async function ColoursPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (!s.plus.tools.colours) notFound();
  const t = await getTranslations("ColourTry");
  const pieces = (s.shopEnabled ? await available(locale) : []).map((p) => { const im = productImage(p); return { slug: p.slug, title: p.title, image: typeof im === "string" ? im : (im?.src ?? null), price: <Price pln={p.price} eur={p.priceEur} />, colours: p.venus.flatMap((v) => [...(PALETTES[v as Sign] ?? [])]) }; });
  return (
    <>
      <InnerHead pic="colours" up={["shop"]} kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <div className="hov-x mx-auto max-w-[1440px]">
        <ColourTry pieces={pieces} />
      </div>
      <NextPages page="colours" here="/shop/colours" />
    </>
  );
}
