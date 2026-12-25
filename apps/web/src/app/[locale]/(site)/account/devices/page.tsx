import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Devices } from "@/components/mine/Devices";
import { getSettings } from "@/lib/settings";

/** Idea B30 of N50. */
export default async function DevicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-devices")).features.myDevices === false) notFound();
  return <Devices />;
}
