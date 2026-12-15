import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/ui/ProductCard";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { SectionHead } from "./SectionHead";

export async function Arrivals({ locale }: { locale: string }) {
  const t = await getTranslations("Home.arrivals");
  const fmt = priceFormatter(locale);
  const { signsIn } = await signNames();
  const labels = await productCardLabels();
  const pieces = (await available()).filter((p) => p.isNew).slice(0, 4);
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-24">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/shop" cta={t("cta")} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4" data-stagger>
        {pieces.map((p) => (
          <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} was={p.onSale && p.was ? fmt.format(p.was) : undefined} signsIn={signsIn} labels={labels} />
        ))}
      </div>
    </section>
  );
}
