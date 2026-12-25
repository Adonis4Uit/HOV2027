import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MatrixFive } from "@/components/oracle/MatrixFive";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMatrixFive({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-five");
  if (!pageOn("/hovapp/five", s.features, s.placeOff)) notFound();
  return <SiteDeck><MatrixFive app /></SiteDeck>;
}
