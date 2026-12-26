import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { MatrixDays } from "@/components/matrix-deep/MatrixDays";
import { deepIn } from "@/lib/brain/matrix-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMatrixDays({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-days");
  if (!pageOn("/hovapp/matrix-days", s.features, s.placeOff)) notFound();
  return <SiteDeck><MatrixDays texts={await deepIn(pickLang(locale), "days")} app /></SiteDeck>;
}
