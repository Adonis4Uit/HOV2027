import { notFound } from "next/navigation";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { WeekRoom } from "@/components/salon/WeekRoom";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { weekList } from "@/lib/week-question";

export const revalidate = 3600;
export default async function AppWeekQuestion({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-question");
  if (!s.sections.community || !pageOn("/hovapp/question", s.features, s.placeOff)) notFound();
  const [fmt, im] = await Promise.all([getFormatter(), getUiMedia()]);
  return <WeekRoom app weeks={weekList(s.weekQuestions, locale, fmt)} img={im["decor.salon-room"]} />;
}
