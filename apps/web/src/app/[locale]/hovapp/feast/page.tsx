import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SignFeast } from "@/components/venus/SignFeast";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSignFeast({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-feast");
  if (!pageOn("/hovapp/feast", s.features, s.placeOff)) notFound();
  return <SignFeast app locale={locale} />;
}
