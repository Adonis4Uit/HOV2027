import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Sign } from "@hov/astro/zodiac";
import { ColourTry } from "@/components/shop/ColourTry";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { priceFormatter } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import { PALETTES } from "@/lib/style";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ColourTry" });
  return { title: `${t("title")} · House of Venus`, description: t("lead") };
}

/** «Your colours from a photo» (idea 2): the colour season from skin and hair, and the pieces in its palette. */
export default async function ColoursPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (!s.plus.tools.colours) notFound();
  const t = await getTranslations("ColourTry");
  const price = priceFormatter(locale);
  const pieces = (s.shopEnabled ? await available() : []).map((p) => { const im = productImage(p); return { slug: p.slug, title: p.title, image: typeof im === "string" ? im : (im?.src ?? null), price: price.format(p.price), colours: p.venus.flatMap((v) => [...(PALETTES[v as Sign] ?? [])]) }; });
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 pb-20 sm:px-6 md:pt-14">
      <Link href="/shop" className="text-[10px] tracking-[0.28em] text-gold uppercase hover:underline">← {t("back")}</Link>
      <p className="mt-6 text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-3 max-w-3xl font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.95]">{t("title")}</h1>
      <p className="mt-4 mb-10 max-w-2xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <ColourTry pieces={pieces} />
    </div>
  );
}
