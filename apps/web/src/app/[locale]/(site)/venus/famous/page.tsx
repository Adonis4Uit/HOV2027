import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { FamousVenus } from "@/components/venus/FamousVenus";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings, sectionOn } from "@/lib/settings";
import { oneSign } from "@/lib/venus-sheet";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Famous" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** /venus/famous: search among famous people, above all by Venus sign (idea 20; switch: Features › famousVenus). */
export default async function FamousPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ sign?: string }> }) {
  const [{ locale }, q] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const s = await getSettings();
  if (s.features.famousVenus === false || !(await sectionOn("venus"))) notFound();
  const [t, { signs, signsIn }] = await Promise.all([getTranslations("Famous"), signNames()]);
  return (
    <>
      <InnerHead pic="famous" up={["venus"]} title={t("title")} lead={t("lead")} width="mid" />
      <div className="mx-auto max-w-[1200px] hov-x pt-8"><FamousVenus signs={signs} signsIn={signsIn} start={oneSign(q.sign)} /></div>
      <NextPages page="icons" here="/venus/famous" />
    </>
  );
}
