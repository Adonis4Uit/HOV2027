import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NumbersCourse } from "@/components/numerology/NumbersCourse";
import { JsonLd } from "@/components/seo/JsonLd";
import { NextPages } from "@/components/ui/NextPages";
import { Link } from "@/i18n/navigation";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "NumbersCourse" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /numerology/course (switch: Features › numbersCourse). */
export default async function NumbersCoursePage({ params }: P) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("numbers-course");
  if (!pageOn("/numerology/course", s.features, s.placeOff) || !(await sectionOn("numerology"))) notFound();
  const [t, tn] = await Promise.all([getTranslations("NumbersCourse"), getTranslations("Numerology")]);
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Course", name: t("title"), description: t("metaDescription"), inLanguage: locale, isAccessibleForFree: true, provider: { "@type": "Organization", name: "House of Venus", url: "https://houseofvenus.pl" }, offers: { "@type": "Offer", price: 0, priceCurrency: "PLN", category: "Free" }, hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: "PT25M" } }} />
      <div className="mx-auto max-w-[1200px] hov-x pt-8 md:pt-12">
        <header className="mb-10 md:mb-14"><Link href="/numerology" className="inline-flex min-h-11 items-center text-[16px] text-gold underline underline-offset-[6px]">{tn("metaTitle")}</Link><h1 className="mt-3 max-w-4xl font-display text-[clamp(2.6rem,8.6vw,5.4rem)] leading-[0.94]">{t("title")}</h1><p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-muted">{t("lead")}</p></header>
        <NumbersCourse signIn="/login?next=/numerology/course" />
      </div>
      <NextPages page="quiz" here="/numerology/course" />
    </>
  );
}
