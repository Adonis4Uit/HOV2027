import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MarsIn } from "@/components/cycles/MarsIn";
import { NextPages } from "@/components/ui/NextPages";
import { isSign } from "@/lib/houses";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

type P = { params: Promise<{ locale: string; sign: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, sign } = await params;
  if (!isSign(sign)) return {};
  const [t, si] = await Promise.all([getTranslations({ locale, namespace: "MarsIn" }), getTranslations({ locale, namespace: "SignsIn" })]);
  return pageMeta(`${t("of", { sign: si(sign) })} · House of Venus`, t(`s.${sign}.line`), locale);
}

/** /astrology/mars/<sign>: one of the twelve. */
export default async function MarsInSignPage({ params }: P) {
  const { locale, sign } = await params;
  setRequestLocale(locale);
  const s = await getSettings("mars-sign");
  if (!isSign(sign) || !pageOn(`/astrology/mars/${sign}`, s.features, s.placeOff) || !(await sectionOn("astrology"))) notFound();
  const { signs, signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <MarsIn signs={signs} signsIn={signsIn} fixed={sign} pair={pageOn("/venus/mars", s.features, s.placeOff)} />
      </div>
      <NextPages page="quiz" here="/astrology/mars" />
    </>
  );
}
