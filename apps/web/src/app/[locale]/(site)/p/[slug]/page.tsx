import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TextPage } from "@/components/layout/TextPage";
import { tr } from "@/lib/articles";
import { getPage } from "@/lib/pages";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getPage(slug);
  return pageMeta(`${p ? tr(p.title, locale) : slug} · House of Venus`, null, locale);
}

/** Any text page written in the dashboard (Pages). */
export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Footer");
  return <TextPage slug={slug} locale={locale} kicker={t("care")} />;
}
