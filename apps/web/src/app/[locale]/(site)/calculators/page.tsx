import { pageMeta } from "@/lib/page-meta";
import { lightImg } from "@/lib/light-img";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { OracleNav } from "@/components/oracle/OracleNav";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { sectionOn } from "@/lib/settings";
import type { SectionKey } from "@/lib/sections";
import { getSiteImages } from "@/lib/site-media";

/** [key, link, icon, section switch that hides it, paid] — texts in messages › Calculators (Admin › Site texts). */
const PIC: Record<string, string> = { matrix: "matrix_pro", compat: "couple", numerology: "numerology", energies: "energies", passport: "calculators", reports: "first_letter", astrology: "year", angel: "angel", couple: "love", numbers: "numbers", tarot: "tarot" };
const ITEMS: [string, string, IconName, SectionKey, boolean?][] = [
  ["matrix", "/matrix", "matrix", "matrix"],
  ["compat", "/matrix#pair", "heart", "matrix"],
  ["numerology", "/numerology", "numerology", "numerology"],
  ["couple", "/numerology#couple", "heart", "numerology"],
  ["angel", "/numerology#angel", "star", "angelHours"],
  ["numbers", "/numbers", "search", "numbers"],
  ["energies", "/matrix/energy", "tarot", "energies"],
  ["passport", "/calculator", "calculator", "calculator"],
  ["astrology", "/astrology", "sun", "astrology"],
  ["tarot", "/tarot", "tarot", "tarot"],
  ["reports", "/reports", "journal", "reports", true],
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Calculators" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function CalculatorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("calculators"))) notFound();
  const t = await getTranslations("Calculators");
  const on = await Promise.all(ITEMS.map(([, , , s]) => sectionOn(s)));
  const list = ITEMS.filter((_, i) => on[i]);
  return (
    <>
      <PageHero image={(await getSiteImages()).covers.calculators} align="center" kicker={t("kicker")} title1={t("title")} lead={t("lead")} />
      <OracleNav current="/calculators" />
      <section className="mx-auto grid max-w-[1200px] gap-4 hov-x py-14 sm:grid-cols-2 md:py-20 lg:grid-cols-3">
        {list.map(([k, href, ic, , paid]) => (
          <Link key={k} href={href} className="group flex min-h-40 flex-col overflow-hidden rounded-xl border border-hairline p-6 transition duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_24px_50px_-30px_rgba(0,0,0,.5)]">
            {PIC[k] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img {...lightImg(`/media/reports/${PIC[k]}.webp`, 390)} alt="" loading="lazy" className="-mx-6 -mt-6 mb-5 aspect-[16/9] w-[calc(100%+3rem)] max-w-none rounded-t-xl object-cover transition duration-700 group-hover:scale-[1.02]" />
            )}
            <span className="flex items-center justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 text-gold transition group-hover:bg-gold group-hover:text-bg"><Icon name={ic} className="h-6 w-6" /></span>
              <span className="rounded-full border border-hairline px-3 py-1 text-[11px] tracking-[0.14em] text-muted uppercase">{paid ? t("paid") : t("free")}</span>
            </span>
            <span className="mt-5 font-display text-2xl leading-tight">{t(`items.${k}.t`)}</span>
            <span className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t(`items.${k}.s`)}</span>
            <span className="mt-4 inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase group-hover:text-gold">{t("open")}<Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </section>
      <NextPages page="calculators" here="/calculators" tight />
    </>
  );
}
