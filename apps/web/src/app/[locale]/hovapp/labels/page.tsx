import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LabelBook } from "@/components/journal/LabelBook";
import type { LabelData } from "@/lib/labels";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppLabels({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-labels");
  if (!s.sections.journal || !pageOn("/hovapp/labels", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("LabelRoom"), getTranslations("LabelBook").then((b): LabelData => ({ fibres: b.raw("fibres") as LabelData["fibres"], clues: b.raw("clues") as LabelData["clues"], marks: b.raw("marks") as LabelData["marks"] }))]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <LabelBook d={x} app />
    </div>
  );
}
