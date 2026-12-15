import { ShopClosed } from "@/components/shop/ShopClosed";
import { getSettings } from "@/lib/settings";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EMPTY_FILTERS, ShopBrowser, type Filters } from "@/components/shop/ShopBrowser";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { categoryLabel, getCategories } from "@/lib/categories";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSiteImages } from "@/lib/site-media";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";

export const revalidate = 60;

type Search = { cat?: string; era?: string; venus?: string; size?: string; sort?: string; q?: string; min?: string; max?: string; new?: string; sale?: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: t("metaTitle"), description: t("lead") };
}

export default async function ShopPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Search> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).shopEnabled) return <ShopClosed />;
  const q = await searchParams;
  const t = await getTranslations("Shop");
  const tm = await getTranslations("Home.manifesto");
  const { signs, signsIn } = await signNames();
  const labels = await productCardLabels();
  const fmt = priceFormatter(locale);
  const products = await available();
  const prices = Object.fromEntries(products.map((p) => [p.slug, fmt.format(p.price)]));
  const was = Object.fromEntries(products.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)]));
  const cats = (await getCategories())
    .filter((c) => c.visible)
    .map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale), count: products.filter((p) => p.category === c.slug).length }))
    .filter((c) => c.count > 0);
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : null);
  const initial: Filters = {
    ...EMPTY_FILTERS,
    cat: cats.some((c) => c.slug === q.cat) ? q.cat! : null,
    era: products.some((p) => p.era === q.era) ? q.era! : null,
    venus: SIGNS.includes(q.venus as Sign) ? (q.venus as Sign) : null,
    size: products.some((p) => p.size === q.size) ? q.size! : null,
    sort: (["asc", "desc", "old", "young", "mine"] as const).find((x) => x === q.sort) ?? "new",
    q: (q.q ?? "").slice(0, 60),
    min: num(q.min),
    max: num(q.max),
    isNew: q.new === "1",
    sale: q.sale === "1",
  };


  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero image={heroImg.shop} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-12">
        <a href="#pieces" className={heroBtn}>{t("browse")}</a>
        <Link href="/shop/sold" className={heroBtnGhost}>{t("soldArchive")} →</Link>
      </PageHero>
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
        editorial={{ image: (await getSiteImages()).atelier.fitting, quote: `${tm("line1")} ${tm("line2")} ${tm("line3")}`, caption: "House of Venus · Warszawa" }}
      />
    </>
  );
}
