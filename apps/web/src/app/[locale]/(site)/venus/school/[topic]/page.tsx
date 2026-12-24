import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { NextPages } from "@/components/ui/NextPages";
import { SchoolLesson } from "@/components/venus/School";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { isLesson, LESSONS } from "@/lib/venus-school";

type P = { params: Promise<{ locale: string; topic: string }> };
export const generateStaticParams = () => LESSONS.map((topic) => ({ topic }));
/** The dates of «Venus retrograde» follow the calendar. */
export const revalidate = 21600;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, topic } = await params, t = await getTranslations({ locale, namespace: "VenusSchool" });
  return isLesson(topic) ? { title: `${t(`topic.${topic}.t`)} · House of Venus`, description: `${t(`topic.${topic}.x`)} ${t("title")}.` } : {};
}

export default async function LessonPage({ params }: P) {
  const { locale, topic } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-lesson");
  if (!isLesson(topic) || !pageOn("/venus/school", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  const t = await getTranslations("VenusSchool");
  return (
    <>
      {topic === "faq" && <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: (t.raw("faq") as [string, string][]).map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }} />}
      <div className="mx-auto max-w-[1200px] hov-x pt-8 md:pt-12"><SchoolLesson k={topic} locale={locale} /></div>
      <NextPages page="quiz" here="/venus/school" />
    </>
  );
}
