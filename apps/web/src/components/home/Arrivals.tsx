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
    <section className="relative overflow-hidden bg-gradient-to-b from-transparent via-surface to-transparent pt-24 pb-10">
      {/* A giant outlined word drifting behind the heading */}
      <div aria-hidden className="pointer-events-none absolute top-10 left-0 flex w-max hov-drift opacity-[0.07] select-none">
        {[0, 1].map((k) => (
          <span key={k} className="pr-16 font-display text-[clamp(7rem,16vw,15rem)] leading-none whitespace-nowrap italic [-webkit-text-stroke:1px_currentColor] text-transparent">
            {t("kicker")} · 1 of 1 · {t("kicker")} · 1 of 1 ·
          </span>
        ))}
      </div>
      <div className="relative mx-auto max-w-[1440px] px-6">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/shop" cta={t("cta")} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4" data-stagger>
        {pieces.map((p) => (
          <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} was={p.onSale && p.was ? fmt.format(p.was) : undefined} signsIn={signsIn} labels={labels} />
        ))}
      </div>
      </div>
    </section>
  );
}
