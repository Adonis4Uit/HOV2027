import { LiveDoor } from "@/components/live/LiveDoor";
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DeckChooser } from "@/components/matrix/DeckChooser";
import { TarotDoors } from "@/components/mine/Doors";
import { RightQuestion } from "@/components/mine/RightQuestion";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import { ScratchMoon } from "@/components/oracle/ScratchMoon";
import { Labyrinth } from "@/components/play/Labyrinth";
import { AskCard } from "@/components/tarot/AskCard";
import { YesNo } from "@/components/tarot/TarotExtras";
import { DayClassic } from "@/components/tarot-room/DayClassic";
import { HashMove } from "@/components/tarot-room/HashMove";
import { RoomLinks } from "@/components/tarot-room/LibraryParts";
import { RoomDoor } from "@/components/tarot-room/RoomDoor";
import { HubTiles } from "@/components/ui/HubTiles";
import { PageHero, heroBtnGhost } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { classicPatches, classicWith } from "@/lib/brain/tarot-read";
import { cardTalk } from "@/lib/card-talk";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "TarotRoom" });
  return pageMeta(`${t("page.meta")} · House of Venus`, t("page.lead"), locale);
}

/** The style-minded chapters live in Tarot Couture and the cards one by one in the library since 25/12: old # links go there. */
const COUTURE = ["table", "week", "themes", "two", "night", "celtic-cross"], LIBRARY = ["learn", "dome", "puzzle", "arcana", "minor", "compare", "spreads"];

/** /tarot: the classic tarot (N63). The reading room first, then the card of the day and the small tools. */
export default async function TarotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("tarot"))) notFound();
  const lang = pickLang(locale), s = await getSettings("tarot"), f = s.features, [t, tn, ui, images, { signs }, patches] = await Promise.all([getTranslations("TarotRoom"), getTranslations("PageNav"), getUiMedia(), getSiteImages(), signNames(), classicPatches()]);
  const couture = pageOn("/tarot/couture", f, s.placeOff), library = pageOn("/tarot/library", f, s.placeOff), on = (k: string) => f[k as keyof typeof f] !== false, doors = on("seasonSpread") || on("cameTrue");
  const texts = Object.fromEntries(Array.from({ length: 22 }, (_, i) => { const c = classicWith(i + 1, lang, patches[String(i + 1)]); return [i + 1, { up: c.up, tip: c.tip }]; }));
  const move = Object.fromEntries([...(couture ? COUTURE.map((k) => [k, `/tarot/couture#${k}`]) : []), ...(library ? LIBRARY.map((k) => [k, `/tarot/library#${k}`]) : [])]);
  const items = [...(s.tarotRooms.classic.on ? ["room-door"] : []), "daily", ...(on("rightQuestion") ? ["question"] : []), ...(on("askCard") ? ["ask"] : []), ...(on("yesNo") ? ["yesno"] : []), ...(on("scratchMoon") ? ["scratch"] : []), ...(on("labyrinth") ? ["labyrinth"] : []), ...(couture || library ? ["rooms"] : [])];
  const box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28";
  return (
    <>
      <HashMove to={move} />
      <PageHero page="tarot" image={images.pages.tarot} align="center" kicker={t("page.kicker")} title1={t("page.t1")} title2={t("page.t2")} lead={t("page.lead")}>
        {couture && <Link href="/tarot/couture" className={heroBtnGhost}>{t("couture.name")} →</Link>}
        {library && <Link href="/tarot/library" className={heroBtnGhost}>{t("links.library.t")} →</Link>}
      </PageHero>
      <OracleNav current="/tarot" />
      {on("pageNav") && <SignChapterNav items={items.map((id) => ({ id, label: tn(id as "daily") }))} />}
      <div className="mx-auto max-w-[1440px] hov-x pt-10 pb-12 md:pt-14 md:pb-20"><LiveDoor /></div>
      <div id="room-door" className="scroll-mt-24"><RoomDoor room="classic" rooms={s.tarotRooms} gates={s.appPlans.gates} signs={signs} image={s.tarotRooms.classic.image || undefined} /></div>
      <DeckChooser />
      <div className="pt-12 md:pt-16"><DayClassic texts={texts} couture={couture} /></div>
      {on("rightQuestion") && <section id="question" className="mx-auto max-w-[1200px] scroll-mt-32 hov-x pt-20 md:pt-28"><RightQuestion to="#room" /></section>}
      {on("askCard") && <section id="ask" className={box}><AskCard talk={await cardTalk(locale)} /></section>}
      {on("yesNo") && <section id="yesno" className={box}><YesNo cover={ui["decor.pendulum"]} /></section>}
      {doors && <section className="mx-auto max-w-[1440px] hov-x pt-20 md:pt-28"><TarotDoors /></section>}
      {on("scratchMoon") && <section id="scratch" className={box}><ScratchMoon /></section>}
      {on("labyrinth") && <section id="labyrinth" className={box}><Labyrinth /></section>}
      <section id="rooms" className={box}><RoomLinks here="classic" couture={couture} library={library} /></section>
      <HubTiles hub="numbers" here="/tarot" />
    </>
  );
}
