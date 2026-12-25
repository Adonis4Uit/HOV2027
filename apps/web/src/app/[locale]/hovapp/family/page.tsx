import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FamilyMatrix } from "@/components/matrix/FamilyMatrix";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppFamilyMatrix({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-family");
  if (!pageOn("/hovapp/family", s.features, s.placeOff)) notFound();
  return <FamilyMatrix app />;
}
