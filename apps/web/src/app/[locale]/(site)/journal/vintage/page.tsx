import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VintageGuide } from "@/components/journal/VintageGuide";
import { BackLink } from "@/components/ui/BackLink";
import { NextPages } from "@/components/ui/NextPages";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { vintageProps } from "@/lib/vintage-page";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "VintageNear" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** /journal/vintage: shops, markets and menders in Poland (idea 44, switch «vintageNear»). */
export default async function VintagePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("vintage-near");
  if (!s.sections.journal || !pageOn("/journal/vintage", s.features, s.placeOff)) notFound();
  const [t, props] = await Promise.all([getTranslations("Journal"), vintageProps(s.vintagePlaces, locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 pb-10 md:pt-10"><BackLink href="/journal">{t("kicker")}</BackLink><div className="mt-6"><VintageGuide {...props} /></div></div>
      <NextPages page="journal" here="/journal/vintage" />
    </>
  );
}
