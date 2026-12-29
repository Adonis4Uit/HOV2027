import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LabelBook } from "@/components/journal/LabelBook";
import type { LabelData } from "@/lib/labels";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "LabelRoom" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/labels (N102, switch «labelBook»). */
export default async function LabelsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("journal-labels");
  if (!s.sections.journal || !pageOn("/journal/labels", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("LabelRoom"), getTranslations("LabelBook").then((b): LabelData => ({ fibres: b.raw("fibres") as LabelData["fibres"], clues: b.raw("clues") as LabelData["clues"], marks: b.raw("marks") as LabelData["marks"] }))]);
  return (
    <>
      <InnerHead pic="tile.labels" width="mid" up={["journal"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-16 md:pt-6"><LabelBook d={x} /></div>
      <NextPages page="journal" here="/journal/labels" />
    </>
  );
}
