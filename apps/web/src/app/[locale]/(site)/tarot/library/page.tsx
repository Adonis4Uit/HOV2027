import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { ELEMENT_ICONS, Icon } from "@/components/icons/Icon";
import { ArcanaGallery } from "@/components/matrix/DeckBits";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { OracleNav } from "@/components/oracle/OracleNav";
import { CardPuzzle } from "@/components/play/CardPuzzle";
import { DeckCompare } from "@/components/play/DeckCompare";
import { LearnCard } from "@/components/play/LearnCard";
import { CardDome } from "@/components/tarot/CardDome";
import { MinorGallery } from "@/components/tarot/MinorGallery";
import { HistoryLine, Schools, Situations } from "@/components/tarot-room/LibraryMore";
import { PairFinder, RoomLinks, SpreadBook, SymbolList } from "@/components/tarot-room/LibraryParts";
import { LibraryHall } from "@/components/tarot-room/LibraryHall";
import { HubTiles } from "@/components/ui/HubTiles";
import { InnerHead } from "@/components/ui/InnerHead";
import { brainFix } from "@/lib/brain/fix";
import { HISTORY, SYMBOLS, togetherIn, WORDS } from "@/lib/brain/tarot-lore";
import { schoolsIn } from "@/lib/brain/tarot-schools";
import { situationsIn } from "@/lib/brain/tarot-situations";
import { getDecks } from "@/lib/decks";
import { SUITS, type Suit } from "@/lib/minor";
import { minorFaces } from "@/lib/minor-server";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";
import { openSpreads } from "@/lib/tarot-rooms";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "TarotRoom" });
  return pageMeta(`${t("lib.title")} · House of Venus`, t("lib.lead"), locale);
}

const H2 = "font-display text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.98] text-balance", LEAD = "mt-4 max-w-2xl text-[17.5px] leading-relaxed text-muted";

/** /tarot/library (switch: Features › tarotLibrary): the 78 cards, the spreads, the pairs, the symbols, the story and the words of the tarot (N65). */
export default async function LibraryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await brainFix();
  const s = await getSettings("tarot-library"), f = s.features;
  if (!pageOn("/tarot/library", f, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  const lang = pickLang(locale), [t, tn, tg, tmi, both, faces, decks] = await Promise.all([getTranslations("TarotRoom"), getTranslations("PageNav"), getTranslations("TarotGuide"), getTranslations("MinorArcana"), togetherIn(lang), minorFaces(lang), getDecks()]), on = (k: string) => f[k as keyof typeof f] !== false;
  const couture = pageOn("/tarot/couture", f, s.placeOff), compare = on("deckCompare") && decks.filter((d) => d.active).length > 1, rooms = (["classic", "couture"] as const).filter((r) => s.tarotRooms[r].on && (r === "classic" || couture)).map((room) => ({ room, spreads: openSpreads(s.tarotRooms, room) }));
  const items = ["arcana", "minor", ...(rooms.length ? ["spreads"] : []), "together", ...(on("tarotSituations") ? ["situations"] : []), "symbols", ...(on("tarotSchools") ? ["schools"] : []), "history", "asking", ...(on("learnCard") ? ["learn"] : []), ...(on("cardDome") ? ["dome"] : []), ...(on("cardPuzzle") ? ["puzzle"] : []), ...(compare ? ["compare"] : []), "words"], box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28";
  return (
    <>
      <InnerHead pic="library" up={["tarot"]} title={t("lib.title")} lead={t("lib.lead")} glow={{ light: "radial-gradient(50% 60% at 82% 20%, rgba(201,164,106,.28), transparent 70%)" }} />
      <OracleNav current="/tarot/library" />
      <SignChapterNav items={items.map((id) => ({ id, label: tn(id as "daily") }))} />
      <LibraryHall s={s} />
      <section id="arcana" className={box}><h2 className={H2}>{t("lib.arcana")}</h2><p className={LEAD}>{t("lib.arcanaText")}</p><ArcanaGallery /></section>
      <section id="minor" className={box}><h2 className={H2}>{tmi("all")}</h2><p className={`${LEAD} mb-8`}>{tmi("lead")}</p><SiteDeck><MinorGallery cards={faces} lang={lang} lead={Object.fromEntries(SUITS.map((x) => [x, tmi(`suit.${x}`)])) as Record<Suit, string>} /></SiteDeck></section>
      {rooms.length > 0 && <section id="spreads" className={box}><h2 className={H2}>{t("lib.spreads")}</h2><p className={`${LEAD} mb-10`}>{t("lib.spreadsText")}</p><SpreadBook rooms={rooms} /></section>}
      <section id="together" className={box}>
        <h2 className={H2}>{t("lib.together")}</h2><p className={`${LEAD} mb-10`}>{t("lib.togetherText")}</p>
        <PairFinder pairs={both.pairs} />
        <div className="mt-16 grid gap-x-14 gap-y-12 lg:grid-cols-2">
          <div><h3 className="font-display text-[1.9rem]">{t("lib.numbers")}</h3><dl className="mt-4">{both.ranks.map(([n, x]) => <div key={n} className="grid grid-cols-[2.4rem_minmax(0,1fr)] gap-3 border-t border-hairline py-3.5"><dt className="font-display text-[1.5rem] leading-none text-gold">{n}</dt><dd className="text-[16.5px] leading-relaxed">{x}</dd></div>)}</dl></div>
          <div>
            <h3 className="font-display text-[1.9rem]">{t("lib.elements")}</h3><dl className="mt-4">{both.elements.map((e) => <div key={e.id} className="grid grid-cols-[2.4rem_minmax(0,1fr)] gap-3 border-t border-hairline py-3.5"><dt><Icon name={ELEMENT_ICONS[e.id as "fire"]} className="mt-1 h-6 w-6 text-gold" title={e.name} /></dt><dd className="text-[16.5px] leading-relaxed">{e.text}</dd></div>)}</dl>
            <h3 className="mt-10 font-display text-[1.9rem]">{t("lib.courts")}</h3><ul className="mt-4">{both.courts.map(([n, x]) => <li key={n} className="border-t border-hairline py-3.5 text-[16.5px] leading-relaxed">{x}</li>)}</ul>
          </div>
        </div>
      </section>
      {on("tarotSituations") && <section id="situations" className={box}><h2 className={H2}>{t("lib.situations")}</h2><p className={`${LEAD} mb-10`}>{t("lib.situationsText")}</p><SiteDeck><Situations list={situationsIn(lang)} /></SiteDeck></section>}
      <section id="symbols" className={box}><h2 className={H2}>{t("lib.symbols")}</h2><p className={`${LEAD} mb-8`}>{t("lib.symbolsText")}</p><SymbolList list={SYMBOLS.map((x) => ({ id: x.id, cards: x.cards, name: x.name[lang], text: x.text[lang] }))} /></section>
      {on("tarotSchools") && <section id="schools" className={box}><h2 className={H2}>{t("lib.schools")}</h2><p className={`${LEAD} mb-10`}>{t("lib.schoolsText")}</p><SiteDeck><Schools list={schoolsIn(lang)} /></SiteDeck></section>}
      <section id="history" className="mt-20 scroll-mt-32 bg-[#21101c] py-16 text-[#F3E9DD] md:mt-28 md:py-24">
        <div className="mx-auto max-w-[1440px] hov-x"><h2 className={H2}>{t("lib.history")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-white/80">{t("lib.historyText")}</p>
          <SiteDeck><HistoryLine list={HISTORY.map((h) => ({ year: h.year[lang], title: h.title[lang], text: h.text[lang], card: h.card }))} /></SiteDeck>
        </div>
      </section>
      <section id="asking" className={box}><h2 className={H2}>{t("lib.asking")}</h2><ul className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2">{[...(t.raw("lib.tips") as string[]), ...(tg.raw("tips") as string[])].map((x) => <li key={x} className="border-t border-hairline pt-5 font-display text-[1.45rem] leading-snug">{x}</li>)}</ul></section>
      {on("learnCard") && <section id="learn" className={box}><LearnCard /></section>}
      {on("cardDome") && <section id="dome" className={box}><SiteDeck><CardDome /></SiteDeck></section>}
      {on("cardPuzzle") && <section id="puzzle" className={box}><CardPuzzle /></section>}
      {compare && <section id="compare" className={box}><DeckCompare /></section>}
      <section id="words" className={box}><h2 className={H2}>{t("lib.words")}</h2><dl className="mt-8 grid gap-x-12 md:grid-cols-2">{WORDS.map((w) => <div key={w.name.en} className="border-t border-hairline py-5"><dt className="font-display text-[1.45rem] leading-tight">{w.name[lang]}</dt><dd className="mt-1.5 text-[16.5px] leading-relaxed">{w.text[lang]}</dd></div>)}</dl></section>
      <section className={box}><RoomLinks here="library" couture={couture} library /></section>
      <HubTiles hub="numbers" here="/tarot/library" />
    </>
  );
}
