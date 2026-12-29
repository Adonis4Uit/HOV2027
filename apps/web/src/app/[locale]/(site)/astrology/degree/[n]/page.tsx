import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SunDegree } from "@/components/cycles/SunDegree";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sunDegree } from "@/lib/sun-degree";

export const revalidate = 86400;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: Promise<{ locale: string; n: string }> }): Promise<Metadata> {
  const { locale, n } = await params, d = sunDegree(Number(n) || 1), t = await getTranslations({ locale, namespace: "SunDegree" }), s = await getTranslations({ locale, namespace: "SignsIn" });
  return pageMeta(`${t("name", { n: d.deg, sign: s(d.sign) })}: ${t(`step.${d.deg as 1}.t`)} · House of Venus`, `${t(`step.${d.deg as 1}.x`)} ${t(`sign.${d.sign}`)}`, locale);
}

/** /astrology/degree/1…360 (switch: Features › sunDegree). */
export default async function OneDegreePage({ params }: { params: Promise<{ locale: string; n: string }> }) {
  const { locale, n } = await params, k = Number(n);
  setRequestLocale(locale);
  const s = await getSettings("sun-degree");
  if (!Number.isInteger(k) || k < 1 || k > 360 || !pageOn("/astrology/degree", s.features, s.placeOff) || !s.sections.astrology) notFound();
  const { signs, signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SunDegree n={k} signs={signs} signsIn={signsIn} />
      </div>
      <HubTiles hub="sky" here="/astrology/degree" />
    </>
  );
}
