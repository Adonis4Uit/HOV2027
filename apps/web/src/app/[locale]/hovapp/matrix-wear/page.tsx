import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FashionNames, SiteDeck } from "@/components/matrix/OracleProvider";
import { MatrixWear } from "@/components/matrix-deep/MatrixWear";
import { wearPieces } from "@/lib/wear-pieces";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMatrixWear({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-wear");
  if (!pageOn("/hovapp/matrix-wear", s.features, s.placeOff)) notFound();
  return <SiteDeck><FashionNames><MatrixWear pieces={await wearPieces(locale)} app /></FashionNames></SiteDeck>;
}
