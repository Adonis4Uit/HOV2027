import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { SignFeast } from "@/components/venus/SignFeast";
import { feastYear } from "@/lib/feast-year";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, [t, ts] = await Promise.all([getTranslations({ locale, namespace: "SignFeast" }), getTranslations({ locale, namespace: "Signs" })]);
  return pageMeta(`${t("metaTitle", { sign: ts(feastYear()[0]!.sign) })} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/feast (switch: Features › signFeast). */
export default async function SignFeastPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-feast");
  if (!pageOn("/venus/feast", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SignFeast locale={locale} />
      </div>
      <NextPages page="quiz" here="/venus/feast" />
    </>
  );
}
