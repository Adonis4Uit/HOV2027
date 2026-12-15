import { getTranslations, setRequestLocale } from "next-intl/server";
import { Arrivals } from "@/components/home/Arrivals";
import { AtelierBand } from "@/components/home/AtelierBand";
import { HomeOracle } from "@/components/home/HomeOracle";
import { CalculatorBand } from "@/components/home/CalculatorBand";
import { DropFeature } from "@/components/home/DropFeature";
import { Hero } from "@/components/home/Hero";
import { Journal } from "@/components/home/Journal";
import { Marquee } from "@/components/home/Marquee";
import { OracleTrio } from "@/components/home/OracleTrio";
import { ReadingsBand } from "@/components/home/ReadingsBand";
import { Manifesto } from "@/components/home/Manifesto";
import { TransitBar } from "@/components/home/TransitBar";
import { VenusSigns } from "@/components/home/VenusSigns";
import { getSettings } from "@/lib/settings";

/** Venus moves ~1°/day: refresh the live sky hourly. */
export const revalidate = 3600;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const ribbon = t.raw("ribbon") as string[];
  const { shopEnabled } = await getSettings();
  return (
    <>
      <TransitBar />
      <Hero />
      <Marquee words={ribbon} />
      <Manifesto />
      {shopEnabled && <Arrivals locale={locale} />}
      {shopEnabled && <DropFeature />}
      <VenusSigns />
      <OracleTrio />
      <HomeOracle />
      <ReadingsBand />
      <AtelierBand />
      <CalculatorBand />
      <Journal locale={locale} />
    </>
  );
}
