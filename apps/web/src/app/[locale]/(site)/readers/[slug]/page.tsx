import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReaderPage, readerOf } from "@/components/team/ReaderPage";
import { pageMeta } from "@/lib/page-meta";
import { bioOf } from "@/lib/staff";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params, [c, t] = await Promise.all([readerOf(slug), getTranslations({ locale, namespace: "Readers" })]);
  return pageMeta(`${c?.name ?? t("title")} · House of Venus`, (c && bioOf(c, locale).slice(0, 180)) || t("title"), locale);
}
/** /readers/<name>: the page of whoever reads the cards (N96, G7). */
export default async function Reader({ params }: P) { const { locale, slug } = await params; setRequestLocale(locale); return <ReaderPage slug={slug} />; }
