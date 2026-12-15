import { ShopClosed } from "@/components/shop/ShopClosed";
import { getSettings } from "@/lib/settings";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ShopBrowser, type Filters } from "@/components/shop/ShopBrowser";
import { Link } from "@/i18n/navigation";
import { CATEGORIES, ERAS, SIZES, available, type Category, type Era } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { ATELIER_IMAGES } from "@/lib/imagery";

export const revalidate = 60;

type Search = { cat?: string; era?: string; venus?: string; size?: string; sort?: string };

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
  const initial: Filters = {
    cat: CATEGORIES.includes(q.cat as Category) ? (q.cat as Category) : null,
    era: ERAS.includes(q.era as Era) ? (q.era as Era) : null,
    venus: SIGNS.includes(q.venus as Sign) ? (q.venus as Sign) : null,
    size: (SIZES as readonly string[]).includes(q.size ?? "") ? q.size! : null,
    sort: q.sort === "asc" || q.sort === "desc" ? q.sort : "new",
  };

  return (
    <>
      <header className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-8 px-6 pt-16 pb-12 md:pt-24">
        <div className="col-span-12 md:col-span-8">
          <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h1 className="mt-6 font-display text-[clamp(3.2rem,8vw,8rem)] leading-[0.88] tracking-[-0.03em]">
            <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
            <span className="hov-mask [--d:160ms]"><em className="font-normal text-plum dark:text-gold">{t("title2")}</em></span>
          </h1>
        </div>
        <div className="col-span-12 flex flex-col justify-end gap-6 md:col-span-4">
          <p className="hov-rise max-w-sm text-[15px] leading-relaxed text-muted [animation-delay:300ms]">{t("lead")}</p>
          <Link href="/shop/sold" className="hov-rise w-fit border-b border-gold pb-1 text-[11px] tracking-[0.28em] uppercase [animation-delay:400ms]">
            {t("soldArchive")} →
          </Link>
        </div>
      </header>
      <ShopBrowser
        products={products}
        prices={prices}
        initial={initial}
        signs={signs}
        signsIn={signsIn}
        labels={labels}
        editorial={{ image: ATELIER_IMAGES.fitting, quote: `${tm("line1")} ${tm("line2")} ${tm("line3")}`, caption: "House of Venus · Kraków" }}
      />
    </>
  );
}
