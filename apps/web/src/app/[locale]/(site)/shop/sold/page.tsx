import { ShopClosed } from "@/components/shop/ShopClosed";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductCard } from "@/components/ui/ProductCard";
import { soldProducts } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: `${t("soldArchive")} · House of Venus`, description: t("soldLead") };
}

export default async function SoldPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).shopEnabled) return <ShopClosed />;
  const t = await getTranslations("Shop");
  const { signsIn } = await signNames();
  const labels = await productCardLabels();
  const fmt = priceFormatter(locale);
  const sold = await soldProducts();
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-16 md:pt-24">
      <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-6 font-display text-[clamp(3rem,7vw,7rem)] leading-[0.9] tracking-[-0.03em]">
        <span className="hov-mask"><span>{t("soldArchive")}</span></span>
      </h1>
      <p className="hov-rise mt-6 max-w-md text-[15px] text-muted">{t("soldLead")}</p>
      <div className="mt-16 grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
        {sold.map((p) => (
          <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} signsIn={signsIn} labels={labels} />
        ))}
      </div>
    </section>
  );
}
