import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { MyBook } from "@/components/book/MyBook";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMyBook({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-my-book");
  if (!pageOn("/hovapp/my-book", s.features, s.placeOff)) notFound();
  return <SiteDeck><MyBook app payment={s.payment} changes={s.book.changes} /></SiteDeck>;
}
