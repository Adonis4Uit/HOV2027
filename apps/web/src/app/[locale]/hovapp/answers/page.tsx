import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { AnswerDeck } from "@/components/oracle/AnswerDeck";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppAnswerDeck({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-answers");
  if (!pageOn("/hovapp/answers", s.features, s.placeOff)) notFound();
  return <AnswerDeck app />;
}
