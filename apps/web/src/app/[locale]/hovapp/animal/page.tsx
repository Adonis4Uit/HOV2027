import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Chinese } from "@/components/cycles/Chinese";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppChinese({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-animal");
  if (!pageOn("/hovapp/animal", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Chinese app signsIn={signsIn} />;
}
