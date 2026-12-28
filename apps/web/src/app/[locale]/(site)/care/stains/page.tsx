import { InnerHead } from "@/components/ui/InnerHead";
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StainAid } from "@/components/care/StainAid";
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
      <InnerHead pic="tile.stains" width="mid" up={s.features.careGuide !== false ? [{ href: "/care", label: c("pageTitle") }] : ["help"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-10 md:pt-6">
        <StainAid />
      </div>
      <NextPages page="care" here="/care/stains" />
    </>
  );
}
