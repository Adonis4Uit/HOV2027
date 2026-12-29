import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConsultPage } from "@/components/arcstyle/ConsultPage";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { getOracle } from "@/lib/oracle";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Consult" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /consultations (switch: Features › styleConsult). */
export default async function ConsultPageSite({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("consultations");
  if (!pageOn("/consultations", s.features, s.placeOff)) notFound();
  const names = (await getOracle()).arcana.map((a) => a.name[pickLang(locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><ConsultPage cfg={s.style} payment={s.payment} names={names} /></div>
      <NextPages page="quiz" here="/consultations" />
    </>
  );
}
