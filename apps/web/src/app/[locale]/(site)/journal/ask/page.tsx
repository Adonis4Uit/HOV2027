import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AskEditors } from "@/components/journal/AskEditors";
import { answeredQuestions } from "@/lib/editor-question";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "AskEditors" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/ask (N102, switch «askEditors»). */
export default async function AskPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("journal-ask");
  if (!s.sections.journal || !pageOn("/journal/ask", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("AskEditors"), answeredQuestions(locale)]);
  return (
    <>
      <InnerHead pic="tile.askeditor" width="mid" up={["journal"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-16 md:pt-6"><AskEditors list={x} /></div>
      <NextPages page="journal" here="/journal/ask" />
    </>
  );
}
