import { getTranslations } from "next-intl/server";
import { ArrivalsGrid } from "./ArrivalsGrid";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { SectionHead } from "./SectionHead";

export async function Arrivals({ locale }: { locale: string }) {
  const t = await getTranslations("Home.arrivals");
  const fmt = priceFormatter(locale);
  const { signsIn } = await signNames();
  const labels = await productCardLabels();
  // A few more than shown, so the visitor's own Venus can rise to the front.
  const pieces = (await available(locale)).filter((p) => p.isNew).slice(0, 8);
  if (!pieces.length) return null;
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
      <div className="relative mx-auto max-w-[1440px] hov-x">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/shop" cta={t("cta")} />
      <ArrivalsGrid
        pieces={pieces}
        prices={Object.fromEntries(pieces.map((p) => [p.slug, fmt.format(p.price)]))}
        was={Object.fromEntries(pieces.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)]))}
        signsIn={signsIn}
        labels={labels}
      />
      </div>
    </section>
  );
}
