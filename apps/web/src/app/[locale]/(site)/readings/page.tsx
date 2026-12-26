import { AwayNote } from "@/components/ui/AwayNote";
import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { eurOf } from "@/lib/money";
import { OracleNav } from "@/components/oracle/OracleNav";
import { notFound } from "next/navigation";
import { getOracleHelpers } from "@/lib/oracle";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { ReadingOrder } from "@/components/readings/ReadingOrder";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { getSettings, type ReadingKind, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Readings" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export const revalidate = 300;

/** Static (cached) page: the chosen reading (?kind=) is read in the browser by ReadingOrder. */
export default async function ReadingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("readings"))) notFound();
  const { arcanum } = await getOracleHelpers();
  const t = await getTranslations("Readings");
  const fmt = await getFormatter();
  const s = await getSettings();
  const lang = pickLang(locale);
  const money = Object.fromEntries(
    (Object.keys(s.readingPrices) as ReadingKind[]).flatMap((k) => (["PLN", "EUR"] as const).map((c) => [`${k}-${c}`, fmt.number(c === "EUR" ? eurOf(s.readingPrices[k].PLN, s.readingPrices[k].EURfix, s.fx.eur_pln) : s.readingPrices[k].PLN, { style: "currency", currency: c, minimumFractionDigits: 0, maximumFractionDigits: 2 })])),
  );
  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero page="readings" image={heroImg.readings} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-20"
        aside={<div className="flex gap-4">
          {[2, 3, 17].map((n, i) => (
            <div key={n} className="w-[150px]" style={{ transform: `rotate(${(i - 1) * 6}deg) translateY(${i === 1 ? -16 : 0}px)` }}>
              <ArcanumCard a={arcanum(n)} lang={lang} sizes="150px" />
            </div>
          ))}
        </div>} />
      <OracleNav current="/readings" className="-mt-14 mb-14" />
      <section className="mx-auto max-w-[1440px] hov-x">
        <AwayNote place="readings" className="mb-8 max-w-3xl" />
        <Suspense>
          <ReadingOrder prices={s.readingPrices} payment={s.payment} money={money} initialKind="complete" />
        </Suspense>
      </section>
      <NextPages page="readings" here="/readings" />
    </>
  );
}
