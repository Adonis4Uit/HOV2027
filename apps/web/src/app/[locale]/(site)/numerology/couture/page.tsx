import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import { SheetLinks, type SheetLink } from "@/components/sheet/SheetLinks";
import { SheetRoom } from "@/components/sheet/SheetRoom";
import { SheetWall } from "@/components/sheet/SheetWall";
import { HubTiles } from "@/components/ui/HubTiles";
import { PageHero } from "@/components/ui/PageHero";
import { wallOf } from "@/lib/brain/wall";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import { arcanumFace as face, pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SheetRoom.number.couture" });
  return pageMeta(`${t("name")} · House of Venus`, t("text"), locale);
}

/** /numerology/couture (switch: Features › numbersCouture): the numbers of a person read as cut, fabric, colour and scent (N67). */
export default async function NumbersCouturePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params, lang = pickLang(locale);
  setRequestLocale(locale);
  const s = await getSettings("numbers-couture"), f = s.features, open = (p: string) => pageOn(p, f, s.placeOff);
  if (!open("/numerology/couture") || !(await sectionOn("numerology"))) notFound();
  const [t, tw, tn, ui, images, wall] = await Promise.all([getTranslations("SheetRoom.number.couture"), getTranslations("SheetRoom.wall.number"), getTranslations("PageNav"), getUiMedia(), getSiteImages(), wallOf("number", lang)]);
  const box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28";
  const links = ([["num", true], ["matC", open("/matrix/couture") && s.sections.matrix], ["tarC", open("/tarot/couture") && s.sections.tarot]] as [SheetLink, boolean][]).filter(([, on]) => on).map(([k]) => k), words = t("name").split(" ");
  const items = ["sheet", "wardrobe", "rooms"].filter((k) => k !== "sheet" || s.readingRooms.number.couture.on);
  return (
    <>
      <PageHero page="numbersCouture" image={images.covers.numberscouture} align="center" kicker="House of Venus" title1={words[0]!} title2={words.slice(1).join(" ")} lead={t("text")} />
      <OracleNav current="/numerology/couture" />
      {f.pageNav !== false && <SignChapterNav items={items.map((id) => ({ id, label: tn(id as "sheet") }))} />}
      {s.readingRooms.number.couture.on && <div className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24"><SheetRoom about="number" couture rooms={s.readingRooms} other={s.readingRooms.number.classic.on} gates={s.appPlans.gates} /></div>}
      <section id="wardrobe" className={box}>
        <h2 className="max-w-3xl font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.02] text-balance">{tw("t")}</h2><p className="mt-5 mb-12 max-w-2xl text-[18px] leading-relaxed text-muted">{tw("d")}</p>
        <SheetWall items={wall} first={12} />
      </section>
      <section id="rooms" className={box}><SheetLinks list={links} img={{ num: ui["number.7"], numC: ui["number.6"], mat: face(21), matC: face(3), tarC: face(17) }} /></section>
      <HubTiles hub="numbers" here="/numerology/couture" />
    </>
  );
}
