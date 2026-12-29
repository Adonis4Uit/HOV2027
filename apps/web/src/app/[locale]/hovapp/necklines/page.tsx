import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FaceLines } from "@/components/venus/FaceLines";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppFaceLines({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-necklines");
  if (!pageOn("/hovapp/necklines", s.features, s.placeOff)) notFound();
  return <FaceLines app lang={pickLang(locale)} />;
}
