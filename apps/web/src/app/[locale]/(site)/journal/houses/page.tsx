import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseList } from "@/components/journal/HouseStories";
import { houseOfWeek } from "@/lib/why";
import { BackLink } from "@/components/ui/BackLink";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "HouseStories" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/houses: ten fashion houses, one story a week (C38, switch «houseStories»). */
export default async function HousesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("fashion-houses");
  if (!s.sections.journal || !pageOn("/journal/houses", s.features, s.placeOff)) notFound();
  const [t, j] = await Promise.all([getTranslations("HouseStories"), getTranslations("Journal")]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <BackLink href="/journal">{j("kicker")}</BackLink>
        <h1 className="mt-8 max-w-4xl font-display text-[clamp(2.9rem,9vw,5.6rem)] leading-[0.93] text-balance">{t("title")}</h1>
        <p className="mt-6 mb-12 max-w-xl text-[18px] leading-relaxed opacity-85 md:mb-16">{t("lead")}</p>
        <HouseList locale={locale} week={houseOfWeek(s.journalWeek)} />
      </div>
      <NextPages page="journal" here="/journal/houses" />
    </>
  );
}
