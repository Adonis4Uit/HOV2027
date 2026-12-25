import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Chinese } from "@/components/cycles/Chinese";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Chinese" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/chinese: the Chinese animal of the birth year with the sign of Venus (idea 23, switch «chineseVenus»). */
export default async function ChinesePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("chinese");
  if (!s.sections.astrology || !pageOn("/astrology/chinese", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <Chinese signsIn={signsIn} />
      </div>
      <HubTiles hub="sky" here="/astrology/chinese" />
    </>
  );
}
