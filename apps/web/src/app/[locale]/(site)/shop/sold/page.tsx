import { pageMeta } from "@/lib/page-meta";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { EmptyBox } from "@/components/ui/EmptyBox";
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
  return pageMeta(`${t("soldArchive")} · House of Venus`, t("soldLead"), locale);
}

export default async function SoldPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).shopEnabled) return <ShopClosed />;
  const [t, tn] = await Promise.all([getTranslations("Shop"), getTranslations("Nav")]);
  const { signsIn } = await signNames();
  const labels = await productCardLabels();
  const fmt = priceFormatter(locale);
  const sold = await soldProducts(locale);
  return (
    <>
      <InnerHead pic="sold" up={["shop"]} kicker={t("kicker")} title={t("soldArchive")} lead={t("soldLead")} />
      <section className="hov-x mx-auto max-w-[1440px]">
      {!sold.length && <EmptyBox icon="shop" title={t("soldEmpty")} href="/shop" cta={tn("shop")} />}
      <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
        {sold.map((p) => (
          <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} signsIn={signsIn} labels={labels} />
        ))}
      </div>
      </section>
      <NextPages page="sold" here="/shop/sold" />
    </>
  );
}
