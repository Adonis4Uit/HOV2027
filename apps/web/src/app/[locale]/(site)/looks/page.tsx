import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { LooksRoom } from "@/components/extras/LooksRoom";
import { challengeOf, isoWeek, prevWeek } from "@/lib/extras";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Extras.looks" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** The community's look of the week and the monthly style challenge. */
export default async function LooksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("looks");
  if (!s.features.lookOfWeek && !s.features.challenges) notFound();
  const t = await getTranslations("Extras.looks");
  const now = new Date();
  const week = isoWeek(now);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return (
    <>
    <div>
      <ExtrasHead pic="tile.looks" up={["salon"]} icon="star" kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <LooksRoom week={week} prev={prevWeek(week)} month={`${now.getFullYear()}-${mm}`} challenge={challengeOf(`${now.getFullYear()}-${mm}`, locale, s.extras)} />
    </div>
      <NextPages page="looks" here="/looks" />
    </>
  );
}
