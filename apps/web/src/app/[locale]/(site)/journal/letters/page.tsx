import { InnerHead } from "@/components/ui/InnerHead";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LettersRoom } from "@/components/journal/LettersRoom";
import { publishedLetters } from "@/lib/reader-letters";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "ReaderLetters" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/letters: true stories written by the clients (C36, switch «readerLetters»). */
export default async function LettersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("reader-letters");
  if (!s.sections.journal || !pageOn("/journal/letters", s.features, s.placeOff)) notFound();
  const [t, list] = await Promise.all([getTranslations("ReaderLetters"), publishedLetters(locale)]);
  return (
    <>
      <InnerHead pic="tile.letters" width="mid" up={["journal"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-10 md:pt-6">
        <LettersRoom list={list} />
      </div>
      <NextPages page="journal" here="/journal/letters" />
    </>
  );
}
