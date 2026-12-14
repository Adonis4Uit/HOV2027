import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";

export async function CalculatorBand() {
  const t = await getTranslations("Home.passport");
  const rows = ["venus", "ascendant", "sun", "moon", "element"] as const;
  return (
    <section className="mt-32 bg-ink text-bg">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-12 px-6 py-24">
        <div className="col-span-12 md:col-span-6">
          <p className="text-[11px] tracking-[0.32em] uppercase opacity-60">{t("kicker")}</p>
          <h2 className="mt-6 font-display text-5xl leading-[1] md:text-7xl">{t("title")}</h2>
          <p className="mt-8 max-w-md text-[15px] leading-relaxed opacity-70">{t("lead")}</p>
          <Button href="/calculator" variant="outline" className="mt-10 border-bg hover:bg-bg hover:text-ink">
            {t("cta")}
          </Button>
        </div>
        <dl className="col-span-12 self-end border-t border-bg/20 md:col-span-5 md:col-start-8">
          {rows.map((r) => (
            <div key={r} className="flex items-baseline justify-between border-b border-bg/20 py-4">
              <dt className="text-[11px] tracking-[0.28em] uppercase opacity-60">{t(`rows.${r}`)}</dt>
              <dd className="font-mono text-sm opacity-40">— · —°</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
