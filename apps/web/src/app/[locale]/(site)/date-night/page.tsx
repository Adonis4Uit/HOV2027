import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DateNightStudio } from "@/components/venus/DateNightStudio";
import { PageHero } from "@/components/ui/PageHero";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "DateNight" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** Synastry of style: two Venus signs, two evening looks that answer each other. */
export default async function DateNightPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("datenight");
  if (!settings.lab.datenight) notFound();
  const [t, { signs }, ui] = await Promise.all([getTranslations("DateNight"), signNames(), getUiMedia()]);
  return (
    <>
      <PageHero page="date-night" image={ui["lab.datenight"]!} kicker={t("kicker")} title1={t("pageTitle1")} title2={t("pageTitle2")} lead={t("lead")} />
      <div className="mx-auto max-w-[1440px] hov-x py-16 md:py-24">
        <DateNightStudio signs={signs} cover={ui["decor.coupes"]} shop={settings.shopEnabled} />
      </div>
      <NextPages page="dateNight" here="/date-night" tight />
    </>
  );
}
