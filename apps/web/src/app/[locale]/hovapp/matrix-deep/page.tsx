import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { MatrixDeep } from "@/components/matrix-deep/MatrixDeep";
import { deepIn } from "@/lib/brain/matrix-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMatrixDeep({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-deep");
  if (!pageOn("/hovapp/matrix-deep", s.features, s.placeOff)) notFound();
  return <SiteDeck><MatrixDeep texts={await deepIn(pickLang(locale), "deep")} app /></SiteDeck>;
}
