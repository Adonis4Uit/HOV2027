import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArcHub } from "@/components/arcstyle/ArcHub";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { arcWall } from "@/lib/arc-style";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "ArcStyle" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /matrix/style (switch: Features › arcStyle). */
export default async function ArcHubSite({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("matrix-style");
  if (!pageOn("/matrix/style", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><ArcHub wall={await arcWall(pickLang(locale))} payment={s.payment} /></div>
      <NextPages page="quiz" here="/matrix/style" />
    </>
  );
}
