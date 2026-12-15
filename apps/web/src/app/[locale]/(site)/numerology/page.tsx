import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { NumerologyExperience } from "@/components/matrix/NumerologyExperience";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Numerology" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function NumerologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("numerology"))) notFound();
  const t = await getTranslations("Numerology");
  const ts = await getTranslations("Signs");
  return (
    <>
      <header className="mx-auto max-w-[1100px] px-6 pt-16 pb-14 text-center md:pt-24">
        <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h1 className="mt-6 font-display text-[clamp(3rem,8vw,7.5rem)] leading-[0.88] tracking-[-0.03em]">
          <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
          <span className="hov-mask [--d:160ms]"><em className="font-normal text-plum dark:text-gold">{t("title2")}</em></span>
        </h1>
        <p className="hov-rise mx-auto mt-8 max-w-2xl text-[16px] leading-relaxed text-muted [animation-delay:300ms]">{t("lead")}</p>
      </header>
      <section className="mx-auto max-w-[1440px] px-6">
        <Suspense>
          <NumerologyExperience signNames={Object.fromEntries(SIGNS.map((s) => [s, ts(s)]))} />
        </Suspense>
      </section>
    </>
  );
}
