import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyVenusApp } from "@/components/hovapp/MyVenusApp";
import { myVenusData } from "@/lib/my-venus";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMyVenus({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [s, t] = await Promise.all([getSettings("app-venus"), getTranslations("MyVenus")]);
  if (!pageOn("/hovapp/venus/mine", s.features, s.placeOff)) notFound();
  return <div className="space-y-7"><header className="text-center"><h1 className="font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("metaTitle")}</h1></header><MyVenusApp data={await myVenusData(locale)} /></div>;
}
