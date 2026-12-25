import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StainAid } from "@/components/care/StainAid";
import { BackLink } from "@/components/ui/BackLink";
import { NextPages } from "@/components/ui/NextPages";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Stains" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** /care/stains: first aid for stains (idea 7, switch «stainAid»). */
export default async function StainsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("care-stains");
  if (!pageOn("/care/stains", s.features, s.placeOff)) notFound();
  const [t, c] = await Promise.all([getTranslations("Stains"), getTranslations("Extras.care")]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 pb-10 md:pt-10">
        {s.features.careGuide !== false && <BackLink href="/care">{c("pageTitle")}</BackLink>}
        <h1 className="mt-8 max-w-4xl font-display text-[clamp(2.9rem,9vw,5.6rem)] leading-[0.93] text-balance">{t("title")}</h1>
        <p className="mt-6 mb-12 max-w-xl text-[18px] leading-relaxed opacity-85 md:mb-16">{t("lead")}</p>
        <StainAid />
      </div>
      <NextPages page="care" here="/care/stains" />
    </>
  );
}
