import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/ui/ProductCard";
import { arrivals } from "@/lib/mock";
import { SectionHead } from "./SectionHead";

export async function Arrivals({ locale }: { locale: string }) {
  const t = await getTranslations("Home.arrivals");
  const fmt = new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency: "PLN",
    maximumFractionDigits: 0,
  });
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-24">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/shop" cta={t("cta")} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
        {arrivals.map((p) => (
          <ProductCard key={p.slug} {...p} price={fmt.format(p.price)} matchLabel={t("match")} />
        ))}
      </div>
    </section>
  );
}
