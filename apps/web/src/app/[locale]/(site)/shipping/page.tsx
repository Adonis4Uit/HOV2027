import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TextPage } from "@/components/layout/TextPage";
import { tr } from "@/lib/articles";
import { getPage } from "@/lib/pages";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const p = await getPage("shipping");
  return { title: `${p ? tr(p.title, locale) : "shipping"} · House of Venus` };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Footer");
  return <TextPage slug="shipping" locale={locale} kicker={t("care")} />;
}
