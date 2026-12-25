import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { VenusSheet, type Placement } from "@/components/venus/VenusSheet";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings, sectionOn } from "@/lib/settings";
import { oneSign, sheetData } from "@/lib/venus-sheet";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Sheet" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** /venus/style: the style sheet of a Venus, twelve signs by twelve houses, and when to wear it (switch: Features › styleSheet). */
export default async function VenusStylePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ locale }, q] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const s = await getSettings("venus-style");
  if (s.features.styleSheet === false || !(await sectionOn("venus"))) notFound();
  const [t, { signs, signsIn }, d] = await Promise.all([getTranslations("Sheet"), signNames(), sheetData(locale)]);
  const sign = oneSign(q.sign), n = Number(q.house), house = n >= 1 && n <= 12 ? Math.floor(n) : undefined;
  const place: Placement = q.place === "rising" || q.place === "mc" ? q.place : "venus";
  return (
    <>
      <section className="mx-auto max-w-[1200px] hov-x pt-10 md:pt-16">
        <p className="text-sm text-gold">{t("kicker")}</p>
        <h1 className="mt-3 font-display text-[clamp(2.6rem,7vw,5rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">{t("lead")}</p>
        <VenusSheet key={`${sign}${house}${place}`} className="mt-9" traits={d.traits} pics={d.pics} signs={signs} signsIn={signsIn} start={sign} startHouse={house} startPlace={place} shop={d.shop} />
      </section>
      <section className="mx-auto max-w-[1200px] hov-x pt-16 md:pt-24">
        <h2 className="font-display text-[clamp(2.1rem,4.6vw,3.4rem)] leading-none">{t("whenTitle")}</h2>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{t("whenLead")}</p>
        <ol className="mt-8 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((k) => (
            <li key={k} className="border-t border-hairline">
              <Link href={{ pathname: "/venus/style", query: { ...(sign ? { sign } : {}), house: k } }} className="group flex h-full gap-4 py-5">
                <span className="w-9 shrink-0 font-display text-3xl leading-none text-gold">{k}</span>
                <span className="min-w-0"><span className="block font-display text-xl leading-tight transition-colors group-hover:text-gold">{t(`houses.${k}.area` as "houses.1.area")}</span><span className="mt-1.5 block text-[15px] leading-relaxed text-muted">{t(`houses.${k}.when` as "houses.1.when")}</span></span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <NextPages page="quiz" here="/venus/style" />
    </>
  );
}
