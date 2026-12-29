import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WholeMatrix } from "@/components/arcstyle/WholeMatrix";
import { NextPages } from "@/components/ui/NextPages";
import { arcWall, programs } from "@/lib/arc-style";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "WholeMatrix" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /matrix/complete (switch: Features › matrixPack): where who has bought the whole Matrix is taken. */
export default async function WholeMatrixPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("matrix-complete"), lang = pickLang(locale);
  if (!pageOn("/matrix/complete", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  const page = <WholeMatrix wall={await arcWall(lang)} list={await programs(lang, false)} payment={s.payment} free={s.style.free} />;
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">{page}</div><NextPages page="quiz" here="/matrix/complete" /></>;
}
