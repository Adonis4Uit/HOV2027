import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SchoolIndex } from "@/components/venus/School";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSchool({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-school");
  if (!pageOn("/hovapp/venus/school", s.features, s.placeOff)) notFound();
  return <SchoolIndex app />;
}
