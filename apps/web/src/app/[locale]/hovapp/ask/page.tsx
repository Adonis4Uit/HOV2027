import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AskEditors } from "@/components/journal/AskEditors";
import { answeredQuestions } from "@/lib/editor-question";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;
export default async function AppAsk({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-ask");
  if (!s.sections.journal || !pageOn("/hovapp/ask", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("AskEditors"), answeredQuestions(locale)]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <AskEditors list={x} app />
    </div>
  );
}
