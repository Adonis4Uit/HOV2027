import { getTranslations, setRequestLocale } from "next-intl/server";
import { FlashAuction } from "@/components/shop/FlashAuction";
import { InstallStrip } from "@/components/home/InstallStrip";
import { ClientVoices } from "@/components/home/ClientVoices";
import { Arrivals } from "@/components/home/Arrivals";
import { AtelierBand } from "@/components/home/AtelierBand";
import { HomeOracle } from "@/components/home/HomeOracle";
import { CalculatorBand } from "@/components/home/CalculatorBand";
import { ShowcaseStrip } from "@/components/shop/ShowcaseStrip";
import { DropFeature } from "@/components/home/DropFeature";
import { Hero } from "@/components/home/Hero";
import { HovAppBanner } from "@/components/home/HovAppBanner";
import { Journal } from "@/components/home/Journal";
import { Marquee } from "@/components/home/Marquee";
import { OracleTrio } from "@/components/home/OracleTrio";
import { ReadingsBand } from "@/components/home/ReadingsBand";
import { Manifesto } from "@/components/home/Manifesto";
import { TransitBar } from "@/components/home/TransitBar";
import { VenusSigns } from "@/components/home/VenusSigns";
import { Fragment } from "react";
import { cookies } from "next/headers";
import { AbBeacon } from "@/components/extras/AbBeacon";
import { abHomeOrder } from "@/lib/extras";
import { getSettings } from "@/lib/settings";
import { HomeHello } from "@/components/home/HomeHello";
import { StartBand } from "@/components/start/StartBand";
import { SinceLast } from "@/components/home/SinceLast";
import { StyleSheetBand } from "@/components/home/StyleSheetBand";
import { HOME_BLOCK_NEEDS, type HomeBlockKey } from "@/lib/sections";
import { SocialBand } from "@/components/social/SocialBand";
import { ZineBand } from "@/components/zine/ZineBand";
import { SkyToday } from "@/components/home/SkyToday";
import { ReviewsBand } from "@/components/home/ReviewsBand";
import { WeekAhead } from "@/components/sky/WeekAhead";
import { VenusNow } from "@/components/sky/VenusNow";
import { VenusSystem } from "@/components/sky/VenusSystem";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import { retrograde } from "@/lib/sky";
import { ElementQuiz } from "@/components/quiz/ElementQuiz";
import { venusNow, weekAhead } from "@/lib/sky";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

/** Venus moves ~1°/day: refresh the live sky hourly. */
export const revalidate = 3600;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const ribbon = t.raw("ribbon") as string[];
  const { shopEnabled, sections, home: homeOrder, hovApp, features, extras } = await getSettings("home");
  const hello = features.homeHello !== false;
  // A/B test of the home page (switch in Admin › Extras): the browser's lasting bucket decides the version.
  let ab: "a" | "b" | null = null;
  let home = homeOrder;
  if (features.abHome) {
    const n = Number((await cookies()).get("hov_ab")?.value ?? "-1");
    ab = n >= 0 && n < extras.ab.share ? "b" : "a";
    if (ab === "b") home = abHomeOrder(homeOrder, extras.ab.variant);
  }
  const on = (k: HomeBlockKey) => {
    const need = HOME_BLOCK_NEEDS[k];
    return !need || (need === "shop" ? shopEnabled : sections[need] && (k !== "drop" || shopEnabled));
  };
  const [{ signs, signsIn }, ui, imgs] = await Promise.all([signNames(), getUiMedia(), getSiteImages()]);
  const vn = venusNow();
  const tv = await getTranslations("VenusSystem");
  const signOf = (b: "Sun" | "Mercury" | "Venus") => signs[toZodiac(eclipticLongitude(b, new Date())).sign];
  const blocks: Record<HomeBlockKey, React.ReactNode> = {
    venusSystem: (
      <section className="mx-auto max-w-[1440px] hov-x py-14 md:py-20">
        <VenusSystem
          today={{ sun: { sign: signOf("Sun") }, mercury: { sign: signOf("Mercury"), retro: retrograde("Mercury").retro }, venus: { sign: signOf("Venus"), retro: retrograde("Venus").retro } }}
          labels={{ title: tv("title"), lead: tv("lead"), play: tv("play"), pause: tv("pause"), today: tv("today"), hint: tv("hint"), now: tv("now"), retro: tv("retro"), direct: tv("direct"), open: tv("open"), here: tv("here"), close: tv("close"),
            names: { sun: tv("sun"), mercury: tv("mercury"), venus: tv("venus"), earth: tv("earth") } }}
        />
      </section>
    ),
    weekAhead: <WeekAhead ring={features.weekRing !== false} events={weekAhead()} image={ui["decor.night-window"]} signs={signs} />,
    venusNow: (
      <section className="mx-auto max-w-[1440px] hov-x py-16 md:py-20">
        <VenusNow v={vn} emblem={imgs.emblems[vn.sign]} signs={signs} signsIn={signsIn} />
      </section>
    ),
    quiz: features.elementQuiz !== false && (
      <section className="mx-auto max-w-[1440px] hov-x py-16 md:py-20">
        <ElementQuiz cover={ui["decor.elements"]} />
      </section>
    ),
    styleSheet: <StyleSheetBand />,
    transit: <TransitBar />,
    hero: <Hero />,
    skyToday: <SkyToday />,
    install: <InstallStrip />,
    marquee: <Marquee words={ribbon} />,
    manifesto: <Manifesto />,
    arrivals: <><ShowcaseStrip className="mx-auto mt-14 max-w-[1440px] hov-x" /><Arrivals locale={locale} /></>,
    drop: <DropFeature />,
    signs: <VenusSigns />,
    oracleTrio: <OracleTrio />,
    dailyOracle: <HomeOracle />,
    readings: <ReadingsBand />,
    atelier: <AtelierBand />,
    calculator: <CalculatorBand />,
    journal: <Journal locale={locale} />,
    zine: <ZineBand />,
    social: <SocialBand />,
    reviews: <ReviewsBand />,
  };
  return (
    <>
      {ab && <AbBeacon v={ab} />}
      {home.filter((b) => b.visible && on(b.key)).map((b) => (
        <Fragment key={b.key}>{blocks[b.key]}{b.key === "hero" && hello && <HomeHello />}{b.key === "hero" && <StartBand />}{b.key === "hero" && <SinceLast />}{b.key === "hero" && <FlashAuction locale={locale} className="mx-auto max-w-[1440px] hov-x pt-6" />}</Fragment>
      ))}
      <ClientVoices />
      {hovApp.banner && <HovAppBanner image={hovApp.bannerImage || undefined} />}
    </>
  );
}
