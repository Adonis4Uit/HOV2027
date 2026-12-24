import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LookMachineRoom } from "@/components/venus/LookMachineRoom";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMachine({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-machine");
  if (!pageOn("/hovapp/venus/machine", s.features, s.placeOff)) notFound();
  return <LookMachineRoom locale={locale} app />;
}
