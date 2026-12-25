import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PathRoom } from "@/components/journal/PathRoom";
import { BackLink } from "@/components/ui/BackLink";
import { NextPages } from "@/components/ui/NextPages";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pathsFor } from "@/lib/reading-paths";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "ReadingPaths" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** /journal/paths: the reading paths (idea 45, switch «readingPaths»). */
export default async function PathsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("reading-paths");
  if (!s.sections.journal || !pageOn("/journal/paths", s.features, s.placeOff)) notFound();
  const [t, r, paths] = await Promise.all([getTranslations("Journal"), getTranslations("ReadingPaths"), pathsFor(s.readingPaths, locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <BackLink href="/journal">{t("kicker")}</BackLink>
        <h1 className="mt-8 max-w-4xl font-display text-[clamp(2.9rem,9vw,5.6rem)] leading-[0.93] text-balance">{r("title")}</h1>
        <p className="mt-6 mb-14 max-w-xl text-[18px] leading-relaxed opacity-85 md:mb-20">{r("lead")}</p>
        <PathRoom paths={paths} />
      </div>
      <NextPages page="journal" here="/journal/paths" />
    </>
  );
}
