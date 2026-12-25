import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { WeekRoom } from "@/components/salon/WeekRoom";
import { BackLink } from "@/components/ui/BackLink";
import { NextPages } from "@/components/ui/NextPages";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { weekList } from "@/lib/week-question";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "WeekQuestion" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** /salon/question: one question a week for the whole Salon (idea 42, switch «weekQuestion»). */
export default async function WeekQuestionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("week-question");
  if (!s.sections.community || !pageOn("/salon/question", s.features, s.placeOff)) notFound();
  const [ts, fmt, im] = await Promise.all([getTranslations("Salon"), getFormatter(), getUiMedia()]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 pb-16 md:pt-10 md:pb-24">
        <BackLink href="/salon">{ts("back")}</BackLink>
        <div className="mt-6"><WeekRoom weeks={weekList(s.weekQuestions, locale, fmt)} img={im["decor.salon-room"]} /></div>
      </div>
      <NextPages page="salon" here="/salon/question" />
    </>
  );
}
