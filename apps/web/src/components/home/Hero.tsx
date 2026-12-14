import { SIGNS, type Sign } from "@hov/astro";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { venusNow } from "@/lib/transit";
import { EclipticWheel } from "./EclipticWheel";

export async function Hero() {
  const t = await getTranslations("Home.hero");
  const s = await getTranslations("Signs");
  const v = venusNow();
  const labels = Object.fromEntries(SIGNS.map((k) => [k, s(k)])) as Record<Sign, string>;

  return (
    <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      {/* Image field: Higgsfield hero goes here (full-bleed right half). */}
      <div className="absolute inset-y-0 right-0 w-full md:w-[56%]">
        <Placeholder tone="plum" className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/40 to-transparent md:via-transparent" />
        <EclipticWheel
          venusLongitude={v.longitude}
          labels={labels}
          className="absolute top-1/2 left-1/2 w-[120%] max-w-none -translate-x-1/2 -translate-y-1/2 text-[#EDE6DA]/40 md:w-[95%] md:text-[#EDE6DA]/70"
        />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100svh-var(--hov-header-h)-36px)] max-w-[1440px] flex-col justify-end px-6 pt-24 pb-14 md:pb-20">
        <p className="hov-rise text-[11px] tracking-[0.32em] text-[#EDE6DA]/60 uppercase">{t("kicker")}</p>
        <h1 className="hov-rise mt-6 max-w-[11ch] font-display text-[clamp(3.6rem,10.5vw,10.5rem)] leading-[0.86] tracking-[-0.035em] [animation-delay:120ms]">
          {t("title1")} <em className="font-normal italic text-[#C9A46A]">{t("title2")}</em>
        </h1>
        <div className="hov-rise mt-12 grid gap-10 border-t border-[#EDE6DA]/20 pt-8 [animation-delay:260ms] md:grid-cols-12">
          <p className="max-w-md text-[16px] leading-relaxed text-[#EDE6DA]/75 md:col-span-5">{t("lead")}</p>
          <div className="flex flex-wrap items-center gap-8 md:col-span-7 md:justify-end">
            <Button href="/calculator" variant="pearl">
              {t("cta")}
            </Button>
            <Button href="/shop" variant="link" className="border-[#C9A46A] text-[#EDE6DA]">
              {t("secondary")} <span aria-hidden>→</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
