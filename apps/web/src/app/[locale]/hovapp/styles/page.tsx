import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { StyleBook } from "@/components/venus/StyleBook";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppStyleBook({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-styles");
  if (!pageOn("/hovapp/styles", s.features, s.placeOff)) notFound();
  const names = await signNames();
  return <StyleBook app {...names} looks={s.features.venusLooks !== false} />;
}
