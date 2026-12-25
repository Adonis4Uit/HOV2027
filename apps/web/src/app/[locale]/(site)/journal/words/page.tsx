import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WordRoom } from "@/components/journal/WordRoom";
import { wordOfWeek } from "@/lib/why";
import { inShop, wordViews } from "@/lib/why-view";
import { BackLink } from "@/components/ui/BackLink";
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
  const [t, j, items] = await Promise.all([getTranslations("WordWhy"), getTranslations("Journal"), wordViews(locale)]), shop = !s.shopEnabled ? [] : [...(await inShop(locale, items.map((x) => x.w)))];
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <BackLink href="/journal">{j("kicker")}</BackLink>
        <h1 className="mt-8 max-w-4xl font-display text-[clamp(2.9rem,9vw,5.6rem)] leading-[0.93] text-balance">{t("title")}</h1>
        <p className="mt-6 mb-12 max-w-xl text-[18px] leading-relaxed opacity-85 md:mb-16">{t("lead")}</p>
        <WordRoom items={items} week={wordOfWeek(s.journalWeek)} shop={shop} />
      </div>
      <NextPages page="journal" here="/journal/words" />
    </>
  );
}
