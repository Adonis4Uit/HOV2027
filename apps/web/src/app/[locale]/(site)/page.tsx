import { getTranslations, setRequestLocale } from "next-intl/server";
import { Arrivals } from "@/components/home/Arrivals";
import { AtelierBand } from "@/components/home/AtelierBand";
import { HomeOracle } from "@/components/home/HomeOracle";
import { CalculatorBand } from "@/components/home/CalculatorBand";
import { DropFeature } from "@/components/home/DropFeature";
import { Hero } from "@/components/home/Hero";
import { Journal } from "@/components/home/Journal";
import { Marquee } from "@/components/home/Marquee";
import { Manifesto } from "@/components/home/Manifesto";
import { TransitBar } from "@/components/home/TransitBar";
import { VenusSigns } from "@/components/home/VenusSigns";

/** Venus moves ~1°/day: refresh the live sky hourly. */
export const revalidate = 3600;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const ribbon = t.raw("ribbon") as string[];
  return (
    <>
      <TransitBar />
      <Hero />
      <Marquee words={ribbon} />
      <Manifesto />
      <Arrivals locale={locale} />
      <DropFeature />
      <VenusSigns />
      <HomeOracle />
      <AtelierBand />
      <CalculatorBand />
      <Journal />
    </>
  );
}
