import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Together } from "@/components/astrology/Together";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Together" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** Synastry: two whole birth charts, or a group of up to six, compared planet by planet. */
export default async function TogetherPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("together");
  if (s.sections.astrology === false || s.features.together === false) notFound();
  const [t, { signs, signsIn }] = await Promise.all([getTranslations("Together"), signNames()]);
  return (
    <>
      <InnerHead pic="together" width="mid" up={["astrology"]} kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <div className="hov-x mx-auto max-w-[1200px]">
        <Together signs={signs} signsIn={signsIn} links={{ dateNight: !!s.lab.datenight, matrix: s.sections.matrix !== false }} />
      </div>
      <NextPages page="together" here="/astrology/together" />
    </>
  );
}
