import { SIGNS } from "@hov/astro/zodiac";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { VenusBeauty } from "@/components/venus/VenusBeauty";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { oneSign } from "@/lib/venus-sheet";

export const revalidate = 3600;
export const generateStaticParams = () => SIGNS.map((sign) => ({ sign }));
export default async function AppSignBeauty({ params }: { params: Promise<{ locale: string; sign: string }> }) {
  const { locale, sign } = await params, s = oneSign(sign);
  setRequestLocale(locale);
  const set = await getSettings("app-beauty");
  if (!s || !pageOn("/hovapp/venus/beauty", set.features, set.placeOff)) notFound();
  return <VenusBeauty sign={s} locale={locale} app />;
}
