import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { LookMachineRoom } from "@/components/venus/LookMachineRoom";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "LookMachine" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/machine: the outfit machine (switch: Features › lookMachine). */
export default async function MachinePage({ params }: P) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-machine");
  if (!pageOn("/venus/machine", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return <><div className="mx-auto max-w-[1300px] hov-x pt-6 md:pt-10"><LookMachineRoom locale={locale} /></div><NextPages page="quiz" here="/venus/machine" /></>;
}
