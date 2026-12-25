import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LettersRoom } from "@/components/journal/LettersRoom";
import { publishedLetters } from "@/lib/reader-letters";
import { BackLink } from "@/components/ui/BackLink";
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
  const [t, j, list] = await Promise.all([getTranslations("ReaderLetters"), getTranslations("Journal"), publishedLetters(locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <BackLink href="/journal">{j("kicker")}</BackLink>
        <h1 className="mt-8 max-w-4xl font-display text-[clamp(2.9rem,9vw,5.6rem)] leading-[0.93] text-balance">{t("title")}</h1>
        <p className="mt-6 mb-12 max-w-xl text-[18px] leading-relaxed opacity-85 md:mb-16">{t("lead")}</p>
        <LettersRoom list={list} />
      </div>
      <NextPages page="journal" here="/journal/letters" />
    </>
  );
}
