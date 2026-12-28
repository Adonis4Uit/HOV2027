import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import { ChartParts } from "@/components/sheet/ChartParts";
import { SheetLinks } from "@/components/sheet/SheetLinks";
import { SheetRoom } from "@/components/sheet/SheetRoom";
import { HubTiles } from "@/components/ui/HubTiles";
import { PageHero } from "@/components/ui/PageHero";
import { chartLinks, chartParts, chartPics } from "@/lib/chart-page";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SheetRoom.sky.couture" });
  return pageMeta(`${t("name")} · House of Venus`, t("text"), locale);
}

/** /astrology/chart/couture (switch: Features › chartCouture): the birth chart read for the wardrobe (N71). */
export default async function ChartCouturePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("astrology-chart-couture"), room = s.readingRooms.sky;
  if (!pageOn("/astrology/chart/couture", s.features, s.placeOff) || !(await sectionOn("astrology"))) notFound();
  const [t, tn, ui, images] = await Promise.all([getTranslations("SheetRoom.sky.couture"), getTranslations("PageNav"), getUiMedia(), getSiteImages()]);
  const box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28", links = chartLinks(s, true), parts = chartParts(s), words = t("name").split(" ");
  const items = ([["sheet", room.couture.on], ["parts", parts.length > 0], ["rooms", links.length > 0]] as const).filter(([, on]) => on).map(([id]) => ({ id, label: tn(id) }));
  return (
    <>
      <PageHero page="chartCouture" image={images.covers.chartcouture} align="center" kicker="House of Venus" title1={words[0]!} title2={words.slice(1).join(" ")} lead={t("text")} />
      <OracleNav current="/astrology/chart/couture" />
      {s.features.pageNav !== false && <SignChapterNav items={items} />}
      {room.couture.on && <div className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24"><SheetRoom about="sky" couture rooms={s.readingRooms} other={room.classic.on && pageOn("/astrology/chart", s.features, s.placeOff)} gates={s.appPlans.gates} /></div>}
      {parts.length > 0 && <section id="parts" className={box}><ChartParts list={parts} /></section>}
      {links.length > 0 && <section id="rooms" className={box}><SheetLinks list={links} img={chartPics(ui, images.emblems)} /></section>}
      <HubTiles hub="sky" here="/astrology/chart/couture" />
    </>
  );
}
