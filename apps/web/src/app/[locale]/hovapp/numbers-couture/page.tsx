import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SheetLinks, type SheetLink } from "@/components/sheet/SheetLinks";
import { SheetRoom } from "@/components/sheet/SheetRoom";
import { SheetWall } from "@/components/sheet/SheetWall";
import { wallOf } from "@/lib/brain/wall";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { arcanumFace as face, pickLang } from "@/lib/tarot";

export const revalidate = 3600;
/** HOV APP › the numbers of a person read as cut, fabric, colour and scent: the same room as /numerology/couture. */
export default async function AppNumbersCouture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params, lang = pickLang(locale);
  setRequestLocale(locale);
  const s = await getSettings("app-numbers-couture"), f = s.features, open = (p: string) => pageOn(p, f, s.placeOff);
  if (!open("/hovapp/numbers-couture") || !s.sections.numerology) notFound();
  const [t, tw, ui, wall] = await Promise.all([getTranslations("SheetRoom.number.couture"), getTranslations("SheetRoom.wall.number"), getUiMedia(), wallOf("number", lang)]);
  const links = ([["num", true], ["matC", open("/hovapp/matrix-couture") && s.sections.matrix], ["tarC", open("/hovapp/couture") && s.sections.tarot]] as [SheetLink, boolean][]).filter(([, on]) => on).map(([k]) => k), room = s.readingRooms.number;
  return (
    <div className="space-y-16">
      <header className="text-center"><h1 className="font-display text-[clamp(2.5rem,9.5vw,4.2rem)] leading-[0.98] text-balance">{t("name")}</h1></header>
      {room.couture.on && <SheetRoom app about="number" couture rooms={s.readingRooms} other={room.classic.on} gates={s.appPlans.gates} />}
      <section id="wardrobe" className="scroll-mt-24">
        <h2 className="font-display text-[clamp(1.9rem,6vw,2.8rem)] leading-[1.05] text-balance">{tw("t")}</h2><p className="mt-4 mb-9 text-[17px] leading-relaxed opacity-80">{tw("d")}</p>
        <SheetWall app items={wall} first={6} />
      </section>
      <SheetLinks app list={links} img={{ num: ui["number.7"], numC: ui["number.6"], mat: face(21), matC: face(3), tarC: face(17) }} />
    </div>
  );
}
