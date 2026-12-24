import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SchoolLesson } from "@/components/venus/School";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { isLesson, LESSONS } from "@/lib/venus-school";

export const revalidate = 3600;
export const generateStaticParams = () => LESSONS.map((topic) => ({ topic }));
export default async function AppLesson({ params }: { params: Promise<{ locale: string; topic: string }> }) {
  const { locale, topic } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-lesson");
  if (!isLesson(topic) || !pageOn("/hovapp/venus/school", s.features, s.placeOff)) notFound();
  return <SchoolLesson k={topic} locale={locale} app />;
}
