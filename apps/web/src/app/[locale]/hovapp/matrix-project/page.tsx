import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { ProjectMatrix } from "@/components/matrix-deep/ProjectMatrix";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMatrixProject({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-project");
  if (!pageOn("/hovapp/matrix-project", s.features, s.placeOff)) notFound();
  return <SiteDeck><ProjectMatrix app /></SiteDeck>;
}
