import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WordRoom } from "@/components/journal/WordRoom";
import { wordOfWeek } from "@/lib/why";
import { inShop, wordViews } from "@/lib/why-view";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppWords({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-words");
  if (!s.sections.journal || !pageOn("/hovapp/words", s.features, s.placeOff)) notFound();
  const [t, items] = await Promise.all([getTranslations("WordWhy"), wordViews(locale)]), shop = !s.shopEnabled ? [] : [...(await inShop(locale, items.map((x) => x.w)))];
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <WordRoom items={items} week={wordOfWeek(s.journalWeek)} shop={shop} />
    </div>
  );
}
