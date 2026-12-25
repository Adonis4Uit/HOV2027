import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseStory } from "@/components/journal/HouseStories";
import { BackLink } from "@/components/ui/BackLink";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { HOUSES } from "@/lib/why";
import { inShop } from "@/lib/why-view";

type P = { params: Promise<{ locale: string; house: string }> };
export const generateStaticParams = () => [];
export const revalidate = 3600;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, house } = await params, k = HOUSES.find((x) => x === house);
  if (!k) return {};
  const t = await getTranslations({ locale, namespace: "HouseBook" });
  return pageMeta(`${t(`${k}.t`)}: ${t(`${k}.s`)} · House of Venus`, t(`${k}.p1`), locale, { type: "article" });
}

/** One of the ten stories. */
export default async function HousePage({ params }: P) {
  const { locale, house } = await params, k = HOUSES.find((x) => x === house);
  if (!k) notFound();
  setRequestLocale(locale);
  const s = await getSettings("fashion-houses");
  if (!s.sections.journal || !pageOn("/journal/houses", s.features, s.placeOff)) notFound();
  const [t, b] = await Promise.all([getTranslations("HouseStories"), getTranslations("HouseBook")]), name = b(`${k}.t`);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <div className="mb-8 md:mb-12"><BackLink href="/journal/houses">{t("all")}</BackLink></div>
        <HouseStory locale={locale} k={k} shop={s.shopEnabled && (await inShop(locale, [name])).has(name)} />
      </div>
      <NextPages page="journal" here="/journal/houses" />
    </>
  );
}
