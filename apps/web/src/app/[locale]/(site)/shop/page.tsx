import { pageMeta } from "@/lib/page-meta";
import { Price } from "@/components/shop/Price";
import { NextPages } from "@/components/ui/NextPages";
import { ShopClosed } from "@/components/shop/ShopClosed";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EMPTY_FILTERS, ShopBrowser, type Filters } from "@/components/shop/ShopBrowser";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { categoryLabel, getCategories } from "@/lib/categories";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { ShopWindow } from "@/components/shop/ShopWindow";
import { productImage } from "@/lib/media";
import { ShowcaseStrip } from "@/components/shop/ShowcaseStrip";
import { MonthBanner } from "@/components/shop/MonthStory";
import { PieceOfDay } from "@/components/shop/PieceOfDay";
import { BackOnRail } from "@/components/shop/BackOnRail";
import { FlashAuction } from "@/components/shop/FlashAuction";
import { getSiteImages } from "@/lib/site-media";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { RecentlyViewed } from "@/components/shop/Recent";

export const revalidate = 60;


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return pageMeta(t("metaTitle"), t("lead"), locale);
}

/** Cached page: filters in the address (?venus=leo&cat=coats…) are applied in the browser by ShopBrowser. */
export default async function ShopPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const st = await getSettings("shop");
  if (!st.shopEnabled) return <ShopClosed />;
  const t = await getTranslations("Shop");
  const tct = await getTranslations("ColourTry");
  const tm = await getTranslations("Home.manifesto");
  const { signs, signsIn } = await signNames();
  const labels = await productCardLabels();
  const fmt = priceFormatter(locale);
  const products = await available(locale);
  const prices = Object.fromEntries(products.map((p) => [p.slug, fmt.format(p.price)]));
  const was = Object.fromEntries(products.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)]));
  const cats = (await getCategories())
    .filter((c) => c.visible)
    .map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale), count: products.filter((p) => p.category === c.slug).length }))
    .filter((c) => c.count > 0);
  const initial: Filters = EMPTY_FILTERS;
  // The window changes every Monday: five pieces with a picture, turning through the whole shop.
  const tsw = await getTranslations("ShopWindow");
  const monday = Math.floor((Date.now() / 86_400_000 + 3) / 7);
  const shown = products.filter((p) => productImage(p));
  const week = Array.from({ length: Math.min(5, shown.length) }, (_, i) => shown[(monday * 5 + i) % shown.length]!).map((p) => ({ slug: p.slug, title: p.title, price: <Price pln={p.price} eur={p.priceEur} />, detail: [p.year, p.size].filter(Boolean).join(" · ") || p.fabric, image: productImage(p)! }));


  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero page="shop" image={heroImg.shop} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-12">
        <a href="#pieces" className={heroBtn}>{t("browse")}</a>
        <Link href="/shop/sold" className={heroBtnGhost}>{t("soldArchive")} →</Link>
        {st.plus.tools.colours && <Link href="/shop/colours" className={heroBtnGhost}>{tct("title")} →</Link>}
      </PageHero>
      <FlashAuction locale={locale} className="mx-auto mb-6 max-w-[1440px] hov-x" />
      {st.features.shopWindow !== false && <ShopWindow pieces={week} labels={{ title: tsw("title"), lead: tsw("lead"), open: tsw("open"), close: tsw("close") }} className="mx-auto mb-14 max-w-[1200px] hov-x" />}
      <ShowcaseStrip className="mx-auto mb-12 max-w-[1440px] hov-x" />
      <PieceOfDay locale={locale} className="mx-auto mb-12 max-w-[1440px] hov-x" />
      {st.features.pieceMonth !== false && st.shopEnabled && st.pieceMonth.now && <MonthBanner m={st.pieceMonth.now} className="mx-auto mb-14 max-w-[1440px] hov-x" />}
      {st.features.backOnRail !== false && <BackOnRail locale={locale} className="mx-auto mb-16 max-w-[1440px] hov-x" />}
      <div id="pieces" className="scroll-mt-20" />
      <ShopBrowser
        products={products}
        prices={prices}
        was={was}
        initial={initial}
        signs={signs}
        signsIn={signsIn}
        labels={labels}
        categories={cats}
        signedChip={st.plus.tools.signed}
        editorial={{ image: (await getSiteImages()).atelier.fitting, quote: `${tm("line1")} ${tm("line2")} ${tm("line3")}`, caption: "House of Venus · Warszawa" }}
      />
      <RecentlyViewed className="mx-auto max-w-[1440px] hov-x pt-20" />
      <NextPages page="shop" here="/shop" />
    </>
  );
}
