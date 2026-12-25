import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChartParts } from "@/components/sheet/ChartParts";
import { SheetLinks } from "@/components/sheet/SheetLinks";
import { SheetRoom } from "@/components/sheet/SheetRoom";
import { chartLinks, chartParts, chartPics } from "@/lib/chart-page";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

export const revalidate = 3600;
/** HOV APP › the birth chart read for the wardrobe: the same room as /astrology/chart/couture. */
export default async function AppChartCouture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-chart-couture"), room = s.readingRooms.sky;
  if (!pageOn("/hovapp/chart-couture", s.features, s.placeOff) || !s.sections.astrology) notFound();
  const [t, ui, images] = await Promise.all([getTranslations("SheetRoom.sky.couture"), getUiMedia(), getSiteImages()]), parts = chartParts(s, true);
  return (
    <div className="space-y-16">
      <header className="text-center"><h1 className="font-display text-[clamp(2.5rem,9.5vw,4.2rem)] leading-[0.98] text-balance">{t("name")}</h1></header>
      {room.couture.on && <SheetRoom app about="sky" couture rooms={s.readingRooms} other={room.classic.on && pageOn("/hovapp/chart", s.features, s.placeOff)} gates={s.appPlans.gates} />}
      {parts.length > 0 && <section id="parts" className="scroll-mt-24"><ChartParts app list={parts} /></section>}
      <SheetLinks app list={chartLinks(s, true, true)} img={chartPics(ui, images.emblems)} />
    </div>
  );
}
