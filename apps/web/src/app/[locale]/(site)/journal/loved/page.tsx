import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MostSavedRoom } from "@/components/journal/MostSavedRoom";
import { mostSaved } from "@/lib/most-saved";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "MostSaved" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/loved (N102, switch «mostSaved»). */
export default async function LovedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("journal-loved");
  if (!s.sections.journal || !pageOn("/journal/loved", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("MostSaved"), mostSaved(locale)]);
  return (
    <>
      <InnerHead pic="tile.mostsaved" width="mid" up={["journal"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-16 md:pt-6"><MostSavedRoom d={x} shop={s.shopEnabled !== false} /></div>
      <NextPages page="journal" here="/journal/loved" />
    </>
  );
}
