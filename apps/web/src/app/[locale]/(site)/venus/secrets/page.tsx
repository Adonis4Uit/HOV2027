import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { SecretsIndex } from "@/components/venus/SecretsIndex";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { secretOn, SECRETS } from "@/lib/secrets";
import { getSettings, sectionOn } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Secrets" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}
/** /venus/secrets: the door to the pages of D10–D16. */
export default async function SecretsPage({ params }: P) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-secrets"), open = SECRETS.filter((k) => secretOn(k, s.features) && pageOn(`/venus/secrets/${k}`, s.features, s.placeOff));
  if (!open.length || !pageOn("/venus/secrets", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return <><div className="mx-auto max-w-[1200px] hov-x pt-10 md:pt-16"><SecretsIndex open={open} pics={(await sheetData(locale)).pics} /></div><NextPages page="quiz" here="/venus/secrets" /></>;
}
