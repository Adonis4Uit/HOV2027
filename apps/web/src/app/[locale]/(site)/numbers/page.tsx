import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { OracleNav } from "@/components/oracle/OracleNav";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NumberSearch } from "@/components/numbers/NumberSearch";
import { PageHero } from "@/components/ui/PageHero";
import { getEnergies } from "@/lib/energies";
import { sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "NumberSearch" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function NumbersPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ n?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("numbers"))) notFound();
  const t = await getTranslations("NumberSearch");
  const sp = await searchParams;
  const [en, imgs] = await Promise.all([getEnergies(), getSiteImages()]);
  return (
    <>
      <PageHero image={imgs.pages.numerology} align="center" kicker={t("kicker")} title1={t("title")} lead={t("lead")} />
      <OracleNav current="/numbers" />
      <section className="hov-x py-14 md:py-20">
        <NumberSearch energies={en} start={(sp.n ?? "").slice(0, 40)} />
      </section>
      <NextPages page="numbers" here="/numbers" tight />
    </>
  );
}
