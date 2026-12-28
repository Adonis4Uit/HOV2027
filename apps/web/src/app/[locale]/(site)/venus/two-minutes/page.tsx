import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { TwoMinutes } from "@/components/venus/TwoMinutes";
import { getSettings, sectionOn } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "TwoMinutes" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** /venus/two-minutes: what Venus is, in eight cards (idea 19; switch: Features › twoMinutes). */
export default async function TwoMinutesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (s.features.twoMinutes === false || !(await sectionOn("venus"))) notFound();
  const [t, d] = await Promise.all([getTranslations("TwoMinutes"), sheetData(locale)]);
  const p = d.pics;
  return (
    <>
      <InnerHead pic="tile.twominutes" up={["venus"]} title={t("title")} lead={t("lead")} width="mid" />
      <div className="mx-auto max-w-[1200px] hov-x pt-6"><TwoMinutes pics={[p.libra.look, p.taurus.portrait, p.leo.look, p.capricorn.look, p.gemini.look, p.pisces.look, p.scorpio.still, p.cancer.look]} /></div>
      <NextPages page="quiz" here="/venus/two-minutes" />
    </>
  );
}
