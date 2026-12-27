import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MonthNew } from "@/components/mine/MonthNew";
import { freshThings } from "@/lib/month-new";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "MonthNew" });
  return { ...pageMeta(`${t("title")} · House of Venus`, t("lead"), locale), robots: { index: false } };
}

/** G50: three new things a month (switch: Features › monthNew). The notice of the first of the month opens this page. */
export default async function MonthNewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("month-new");
  if (!pageOn("/new", s.features, s.placeOff)) notFound();
  const tiles = (await getTranslations("Hub")).raw("t") as Record<string, { n?: string; d?: string }>;
  return <div className="mx-auto max-w-[1200px] hov-x pt-10 md:pt-16"><MonthNew all={freshThings(s, pickLang(locale), tiles)} /></div>;
}
