import { CardName } from "@/components/matrix/CardName";
import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { DeckFace } from "@/components/matrix/DeckBits";
import type { Metadata } from "next";
import { OracleNav } from "@/components/oracle/OracleNav";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArcanaQuiz } from "@/components/numbers/ArcanaQuiz";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { getEnergies } from "@/lib/energies";
import { getOracle } from "@/lib/oracle";
import { sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Energy" });
  return pageMeta(`${t("metaIndex")} · House of Venus`, t("lead"), locale);
}

/** The 22 energies in one grid: card, name, one line, link to each page. */
export default async function EnergiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("energies"))) notFound();
  const t = await getTranslations("Energy");
  const l = pickLang(locale);
  const [en, oracle, imgs] = await Promise.all([getEnergies(), getOracle(), getSiteImages()]);
  return (
    <>
      <PageHero image={imgs.covers.energies} align="center" kicker={t("kicker")} title1={t("idxTitle")} lead={t("lead")} />
      <OracleNav current="/matrix/energy" />
      <section className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-4 gap-y-10 hov-x py-14 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {oracle.arcana.map((a) => (
          <Link key={a.n} href={`/matrix/energy/${a.n}`} className="group block">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,.6)]">
              <DeckFace n={a.n} sizes="(min-width:1024px) 200px, 45vw" />
              <span className="absolute top-2 left-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 font-display text-lg text-white backdrop-blur">{a.n}</span>
            </div>
            <p className="mt-3 font-display text-lg leading-tight"><CardName t={a.full[l]} /></p>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{en[a.n]!.plus[l]}</p>
          </Link>
        ))}
      </section>
      <section className="hov-x pb-20"><ArcanaQuiz /></section>
      <NextPages page="energies" here="/matrix/energy" tight />
    </>
  );
}
