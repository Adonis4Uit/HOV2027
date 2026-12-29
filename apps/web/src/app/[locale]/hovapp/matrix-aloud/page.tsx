import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { MatrixAloud } from "@/components/matrix-deep/MatrixAloud";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMatrixAloud({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-aloud");
  if (!pageOn("/hovapp/matrix-aloud", s.features, s.placeOff)) notFound();
  return <SiteDeck><MatrixAloud app /></SiteDeck>;
}
