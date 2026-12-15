import { notFound } from "next/navigation";
import { getOracleHelpers } from "@/lib/oracle";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { ReadingOrder } from "@/components/readings/ReadingOrder";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { getSettings, toEur, type ReadingKind, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Readings" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function ReadingsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ kind?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("readings"))) notFound();
  const { arcanum } = await getOracleHelpers();
  const { kind } = await searchParams;
  const t = await getTranslations("Readings");
  const fmt = await getFormatter();
  const s = await getSettings();
  const lang = pickLang(locale);
  const money = Object.fromEntries(
    (Object.keys(s.readingPrices) as ReadingKind[]).flatMap((k) => (["PLN", "EUR"] as const).map((c) => [`${k}-${c}`, fmt.number(c === "EUR" ? toEur(s.readingPrices[k].PLN, s.fx.eur_pln) : s.readingPrices[k].PLN, { style: "currency", currency: c, maximumFractionDigits: 0 })])),
  );
  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero image={heroImg.readings} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-20"
        aside={<div className="flex gap-4">
          {[2, 3, 17].map((n, i) => (
            <div key={n} className="w-[150px]" style={{ transform: `rotate(${(i - 1) * 6}deg) translateY(${i === 1 ? -16 : 0}px)` }}>
              <ArcanumCard a={arcanum(n)} lang={lang} sizes="150px" />
            </div>
          ))}
        </div>} />
      <section className="mx-auto max-w-[1440px] px-6">
        <Suspense>
          <ReadingOrder prices={s.readingPrices} payment={s.payment} money={money} initialKind={(["matrix", "astral", "numerology", "complete"].includes(kind ?? "") ? kind : "complete") as ReadingKind} />
        </Suspense>
      </section>
    </>
  );
}
