import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { YearCodePage } from "@/components/arcstyle/YearCode";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** The same page as /matrix/year-code, inside the HOV APP. */
export default async function AppYearCodePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-year-code");
  if (!pageOn("/hovapp/year-code", s.features, s.placeOff)) notFound();
  return <SiteDeck><YearCodePage payment={s.payment} free={s.style.free.years} app /></SiteDeck>;
}
