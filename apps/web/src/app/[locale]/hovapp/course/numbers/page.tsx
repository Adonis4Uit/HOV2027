import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { NumbersCourse } from "@/components/numerology/NumbersCourse";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** HOV APP › the numbers course: the same seven lessons as /numerology/course. */
export default async function AppNumbersCourse({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-numbers-course");
  if (!pageOn("/hovapp/course/numbers", s.features, s.placeOff)) notFound();
  const t = await getTranslations("NumbersCourse");
  return <div className="space-y-9"><AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} /><NumbersCourse app signIn={"/hovapp/login?mode=register&next=%2Fhovapp%2Fcourse%2Fnumbers"} /></div>;
}
