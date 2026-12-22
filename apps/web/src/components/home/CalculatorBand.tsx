import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { PassportRows } from "./PassportRows";

export async function CalculatorBand() {
  const t = await getTranslations("Home.passport");
  const rows = ["venus", "ascendant", "sun", "moon", "element"] as const;
  return (
    <section className="mt-32 bg-ink text-bg">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-12 hov-x py-24">
        <div className="col-span-12 md:col-span-6">
          <p className="text-[11px] tracking-[0.32em] uppercase opacity-60">{t("kicker")}</p>
          <h2 className="mt-6 font-display text-5xl leading-[1] md:text-7xl">{t("title")}</h2>
          <p className="mt-8 max-w-md text-[15px] leading-relaxed opacity-70">{t("lead")}</p>
          <Button href="/calculator" variant="outline" className="mt-10 border-bg hover:bg-bg hover:text-ink">
            {t("cta")}
          </Button>
        </div>
        <PassportRows labels={Object.fromEntries(rows.map((r) => [r, t(`rows.${r}`)]))} cta={t("cta")} ctaMine={t("ctaMine")} preview={t("preview")} />
      </div>
    </section>
  );
}
