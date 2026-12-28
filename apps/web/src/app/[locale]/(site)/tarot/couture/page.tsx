import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseDeck } from "@/components/matrix/OracleProvider";
import { TarotDeck } from "@/components/matrix/TarotDeck";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import { NightSpread } from "@/components/play/NightSpread";
import { CelticCross } from "@/components/tarot/CelticCross";
import { CardOfWeek } from "@/components/tarot/TarotExtras";
import { ThemeSpreads } from "@/components/tarot/ThemeSpreads";
import { TwoCards } from "@/components/tarot/TwoCards";
import { RoomLinks } from "@/components/tarot-room/LibraryParts";
import { RoomDoor } from "@/components/tarot-room/RoomDoor";
import { HubTiles } from "@/components/ui/HubTiles";
import { PageHero, heroBtnGhost } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Tarot" });
  return pageMeta("Tarot Couture · House of Venus", t("lead"), locale);
}

/** /tarot/couture (switch: Features › tarotCouture): the cards read for clothes, colours and Venus, always with the House of Venus deck (N63). */
export default async function CouturePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-couture"), f = s.features;
  if (!pageOn("/tarot/couture", f, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  const [t, tr, tn, ui, images, { signs }] = await Promise.all([getTranslations("Tarot"), getTranslations("TarotRoom"), getTranslations("PageNav"), getUiMedia(), getSiteImages(), signNames()]), on = (k: string) => f[k as keyof typeof f] !== false;
  const items = [...(s.tarotRooms.couture.on ? ["room-door"] : []), "daily", "table", "week", ...(on("themeSpreads") ? ["themes"] : []), ...(on("twoCards") ? ["two"] : []), ...(on("nightSpread") ? ["night"] : []), "celtic-cross", "rooms"], box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28";
  return (
    <HouseDeck>
      <PageHero page="tarotCouture" image={images.covers.tarotcouture} align="center" kicker={t("title1") + " " + t("title2")} title1="Tarot" title2="Couture" lead={t("lead")}>
        <Link href="/matrix" className={heroBtnGhost}>{t("toMatrix")} →</Link>
      </PageHero>
      <OracleNav current="/tarot/couture" />
      {on("pageNav") && <SignChapterNav items={items.map((id) => ({ id, label: tn(id as "daily") }))} />}
      <div id="room-door" className="scroll-mt-24"><RoomDoor room="couture" rooms={s.tarotRooms} gates={s.appPlans.gates} signs={signs} image={s.tarotRooms.couture.image || undefined} /></div>
      <div className="pt-10 md:pt-14"><TarotDeck signs={signs} chooser={false} /></div>
      <section id="week" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-16 md:pt-20"><CardOfWeek signs={signs} /></section>
      {on("themeSpreads") && <section id="themes" className={box}><ThemeSpreads /></section>}
      {on("twoCards") && <section id="two" className={box}><TwoCards /></section>}
      {on("nightSpread") && <section id="night" className={box}><NightSpread /></section>}
      <section id="celtic-cross" className={box}><CelticCross /></section>
      <section id="rooms" className={box} aria-label={tr("links.library.t")}><RoomLinks here="couture" couture library={pageOn("/tarot/library", f, s.placeOff)} /></section>
      <HubTiles hub="numbers" here="/tarot/couture" />
    </HouseDeck>
  );
}
