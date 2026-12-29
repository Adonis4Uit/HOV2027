import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookClubRoom } from "@/components/salon/BookClubRoom";
import { clubBooks } from "@/lib/book-club";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "BookClub" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /salon/books (N102, switch «bookClub»). */
export default async function BooksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("salon-books");
  if (!s.sections.community || !pageOn("/salon/books", s.features, s.placeOff)) notFound();
  const [t, x] = await Promise.all([getTranslations("BookClub"), clubBooks(s.bookClub, locale)]);
  return (
    <>
      <InnerHead pic="tile.bookclub" width="mid" up={["salon"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-16 md:pt-6"><BookClubRoom books={x} /></div>
      <NextPages page="salon" here="/salon/books" />
    </>
  );
}
