import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { NumerologyExperience } from "@/components/matrix/NumerologyExperience";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";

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
  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero image={heroImg.numerology} align="center" kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-14" />
      <section className="mx-auto max-w-[1440px] px-6">
        <Suspense>
          <NumerologyExperience signNames={Object.fromEntries(SIGNS.map((s) => [s, ts(s)]))} />
        </Suspense>
      </section>
    </>
  );
}
