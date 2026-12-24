import { SIGNS } from "@hov/astro/zodiac";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { VenusLooks } from "@/components/venus/VenusLooks";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { oneSign } from "@/lib/venus-sheet";

export const revalidate = 3600;
export const generateStaticParams = () => SIGNS.map((sign) => ({ sign }));
export default async function AppSignLooks({ params }: { params: Promise<{ locale: string; sign: string }> }) {
  const { locale, sign } = await params, s = oneSign(sign);
  setRequestLocale(locale);
  const set = await getSettings("app-looks");
  if (!s || !pageOn("/hovapp/venus/looks", set.features, set.placeOff)) notFound();
  return <VenusLooks sign={s} locale={locale} app />;
}
