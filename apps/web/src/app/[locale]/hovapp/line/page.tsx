import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { OneLine } from "@/components/oracle/OneLine";
import { warsawIso } from "@/lib/sky-sentence";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppOneLine({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-line");
  if (!pageOn("/hovapp/line", s.features, s.placeOff)) notFound();
  return <OneLine app first={warsawIso()} own={s.skyLines.own} />;
}
