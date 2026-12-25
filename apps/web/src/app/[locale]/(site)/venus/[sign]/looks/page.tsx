import { pageMeta } from "@/lib/page-meta";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { VenusLooks } from "@/components/venus/VenusLooks";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { oneSign } from "@/lib/venus-sheet";

type P = { params: Promise<{ locale: string; sign: string }> };
export const generateStaticParams = () => SIGNS.map((sign) => ({ sign }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, sign } = await params, s = oneSign(sign);
  const t = await getTranslations({ locale, namespace: "VenusLooks" });
  return pageMeta(`${s ? t("of", { sign: (await getTranslations({ locale, namespace: "SignsIn" }))(s) }) : t("metaTitle")} · House of Venus`, t("metaDescription"), locale, { own: true });
}

export default async function SignLooksPage({ params }: P) {
  const { locale, sign } = await params, s = oneSign(sign);
  setRequestLocale(locale);
  const set = await getSettings("venus-looks");
  if (!s || !pageOn("/venus/looks", set.features, set.placeOff) || !(await sectionOn("venus"))) notFound();
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><VenusLooks sign={s} locale={locale} /></div><NextPages page="quiz" here="/venus/looks" /></>;
}
