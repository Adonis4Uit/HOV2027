import { notFound } from "next/navigation";
import { getOracleHelpers } from "@/lib/oracle";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { ReadingOrder } from "@/components/readings/ReadingOrder";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { getSettings, toEur, type ReadingKind, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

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
  return (
    <>
      <header className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-6 pt-16 pb-20 md:pt-24 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h1 className="mt-6 font-display text-[clamp(3rem,7vw,6.5rem)] leading-[0.9] tracking-[-0.03em]">
            <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
            <span className="hov-mask [--d:160ms]"><em className="font-normal text-plum dark:text-gold">{t("title2")}</em></span>
          </h1>
          <p className="hov-rise mt-8 max-w-2xl text-[16px] leading-relaxed text-muted [animation-delay:300ms]">{t("lead")}</p>
        </div>
        <div className="hidden gap-4 lg:flex">
          {[2, 3, 17].map((n, i) => (
            <div key={n} className="w-[150px]" style={{ transform: `rotate(${(i - 1) * 6}deg) translateY(${i === 1 ? -16 : 0}px)` }}>
              <ArcanumCard a={arcanum(n)} lang={lang} sizes="150px" />
            </div>
          ))}
        </div>
      </header>
      <section className="mx-auto max-w-[1440px] px-6">
        <Suspense>
          <ReadingOrder prices={s.readingPrices} payment={s.payment} money={money} initialKind={(["matrix", "astral", "numerology", "complete"].includes(kind ?? "") ? kind : "complete") as ReadingKind} />
        </Suspense>
      </section>
    </>
  );
}
