import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookClubRoom } from "@/components/salon/BookClubRoom";
import { clubBooks } from "@/lib/book-club";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppBooks({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-books");
  if (!s.sections.community || !pageOn("/hovapp/books", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("BookClub"), clubBooks(s.bookClub, locale)]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <BookClubRoom books={x} app />
    </div>
  );
}
