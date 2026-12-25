import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LettersRoom } from "@/components/journal/LettersRoom";
import { publishedLetters } from "@/lib/reader-letters";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;
export default async function AppLetters({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-letters");
  if (!s.sections.journal || !pageOn("/hovapp/letters", s.features, s.placeOff)) notFound();
  const [t, list] = await Promise.all([getTranslations("ReaderLetters"), publishedLetters(locale)]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <LettersRoom list={list} app />
    </div>
  );
}
