import { InnerHead } from "@/components/ui/InnerHead";
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PathRoom } from "@/components/journal/PathRoom";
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
  const [r, paths] = await Promise.all([getTranslations("ReadingPaths"), pathsFor(s.readingPaths, locale)]);
  return (
    <>
      <InnerHead pic="tile.paths" width="mid" up={["journal"]} title={r("title")} lead={r("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-10 md:pt-6">
        <PathRoom paths={paths} />
      </div>
      <NextPages page="journal" here="/journal/paths" />
    </>
  );
}
