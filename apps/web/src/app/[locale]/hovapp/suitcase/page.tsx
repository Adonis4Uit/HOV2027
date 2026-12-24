import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Suitcase } from "@/components/shop/Suitcase";
import { getSettings } from "@/lib/settings";

/** HOV APP › The suitcase: what to pack for a trip. */
export default async function AppSuitcase({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("app-suitcase")).features.suitcase === false) notFound();
  return <Suitcase app />;
}
