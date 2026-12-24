import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Goddesses } from "@/components/venus/Goddesses";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppGoddesses({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-goddesses");
  if (!pageOn("/hovapp/goddesses", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Goddesses app signsIn={signsIn} />;
}
