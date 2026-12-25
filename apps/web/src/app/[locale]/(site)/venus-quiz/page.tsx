import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VenusQuiz } from "@/components/quiz/VenusQuiz";
import { getSettings } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "VenusQuiz" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead", { n: 8 }), locale);
}

/** «Which Venus are you?»: a quiz to share (switch: Admin › HOV APP › Features › Quiz). */
export default async function VenusQuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [s, imgs, ui] = await Promise.all([getSettings("quiz"), getSiteImages(), getUiMedia()]);
  if (!s.features.quiz) notFound();
  const emblems = Object.fromEntries(Object.entries(imgs.emblems).map(([k, v]) => [k, typeof v === "string" ? v : v.src]));
  return (
    <>
    <section className="mx-auto max-w-[1200px] hov-x pt-10 md:pt-16">
      <VenusQuiz cover={ui["decor.elements"]} emblems={emblems} />
    </section>
      <NextPages page="quiz" here="/venus-quiz" />
    </>
  );
}
