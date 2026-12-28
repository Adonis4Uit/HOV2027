import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { MatrixCompat } from "@/components/matrix/MatrixCompat";
import { SideProvider } from "@/components/matrix/Side";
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
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SheetRoom.matrix.couture" });
  return pageMeta(`${t("name")} · House of Venus`, t("text"), locale);
}

/** /matrix/couture (switch: Features › matrixCouture): the arcana of a person read for the wardrobe (N67). */
export default async function MatrixCouturePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params, lang = pickLang(locale);
  setRequestLocale(locale);
  const s = await getSettings("matrix-couture"), f = s.features, open = (p: string) => pageOn(p, f, s.placeOff);
  if (!open("/matrix/couture") || !(await sectionOn("matrix"))) notFound();
  const [t, tw, tn, ui, images, wall] = await Promise.all([getTranslations("SheetRoom.matrix.couture"), getTranslations("SheetRoom.wall.matrix"), getTranslations("PageNav"), getUiMedia(), getSiteImages(), wallOf("matrix", lang)]);
  const box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28";
  const links = ([["mat", true], ["numC", open("/numerology/couture") && s.sections.numerology], ["tarC", open("/tarot/couture") && s.sections.tarot]] as [SheetLink, boolean][]).filter(([, on]) => on).map(([k]) => k), words = t("name").split(" ");
  const items = ["sheet", "pair", "wardrobe", "rooms"].filter((k) => k !== "sheet" || s.readingRooms.matrix.couture.on);
  return (
    <>
      <PageHero page="matrixCouture" image={images.covers.matrixcouture} align="center" kicker="House of Venus" title1={words[0]!} title2={words.slice(1).join(" ")} lead={t("text")} />
      <OracleNav current="/matrix/couture" />
      {f.pageNav !== false && <SignChapterNav items={items.map((id) => ({ id, label: tn(id as "sheet") }))} />}
      {s.readingRooms.matrix.couture.on && <div className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24"><SheetRoom about="matrix" couture rooms={s.readingRooms} other={s.readingRooms.matrix.classic.on} gates={s.appPlans.gates} /></div>}
      <section id="pair" className={box}><SideProvider initial="couture" wear={false}><MatrixCompat /></SideProvider></section>
      <section id="wardrobe" className={box}>
        <h2 className="max-w-3xl font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.02] text-balance">{tw("t")}</h2><p className="mt-5 mb-12 max-w-2xl text-[18px] leading-relaxed text-muted">{tw("d")}</p>
        <SheetWall items={wall} first={9} />
      </section>
      <section id="rooms" className={box}><SheetLinks list={links} img={{ num: ui["number.7"], numC: ui["number.6"], mat: face(21), matC: face(3), tarC: face(17) }} /></section>
      <HubTiles hub="numbers" here="/matrix/couture" />
    </>
  );
}
