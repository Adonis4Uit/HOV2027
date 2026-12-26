import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { MyMatrix } from "@/components/mine/MyMatrix";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** N92: my Matrix and my numbers, for life and for fashion (switch «mySides»). */
export default async function AccountMatrixPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("acc-matrix"), { matrix, numerology } = s.sections;
  if (!(matrix || numerology) || !pageOn("/account/matrix", s.features, s.placeOff)) notFound();
  return <SiteDeck><MyMatrix rooms={s.readingRooms} matrix={matrix} numbers={numerology} gates={s.appPlans.gates} /></SiteDeck>;
}
