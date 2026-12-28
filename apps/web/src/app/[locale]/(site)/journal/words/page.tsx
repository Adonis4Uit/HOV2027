import { InnerHead } from "@/components/ui/InnerHead";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WordRoom } from "@/components/journal/WordRoom";
import { wordOfWeek } from "@/lib/why";
import { inShop, wordViews } from "@/lib/why-view";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "WordWhy" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/words: a fashion word every week (C37, switch «wordWhy»). */
export default async function WordsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("fashion-words");
  if (!s.sections.journal || !pageOn("/journal/words", s.features, s.placeOff)) notFound();
  const [t, items] = await Promise.all([getTranslations("WordWhy"), wordViews(locale)]), shop = !s.shopEnabled ? [] : [...(await inShop(locale, items.map((x) => x.w)))];
  return (
    <>
      <InnerHead pic="tile.words" width="mid" up={["journal"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-10 md:pt-6">
        <WordRoom items={items} week={wordOfWeek(s.journalWeek)} shop={shop} />
      </div>
      <NextPages page="journal" here="/journal/words" />
    </>
  );
}
