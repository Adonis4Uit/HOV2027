import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppMinor } from "@/components/hovapp/AppMinor";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { LearnCard } from "@/components/play/LearnCard";
import { CardDome } from "@/components/tarot/CardDome";
import { PairFinder, RoomLinks, SpreadBook, SymbolList } from "@/components/tarot-room/LibraryParts";
import { brainFix } from "@/lib/brain/fix";
import { HISTORY, SYMBOLS, togetherIn, WORDS } from "@/lib/brain/tarot-lore";
import { minorSheets } from "@/lib/minor-server";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";
import { openSpreads } from "@/lib/tarot-rooms";

export const revalidate = 3600;
const H2 = "font-display text-[clamp(2rem,7vw,3rem)] leading-[1]", P = "mt-3 mb-7 text-[17px] leading-relaxed opacity-80";
/** HOV APP › the tarot library. */
export default async function AppLibrary({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await brainFix();
  const s = await getSettings("app-library"), f = s.features, lang = pickLang(locale);
  if (!pageOn("/hovapp/library", f, s.placeOff) || !s.sections.tarot) notFound();
  const [t, both, cards] = await Promise.all([getTranslations("TarotRoom"), togetherIn(lang), minorSheets(lang)]), couture = pageOn("/hovapp/couture", f, s.placeOff), rooms = (["classic", "couture"] as const).filter((r) => s.tarotRooms[r].on && (r === "classic" || couture)).map((room) => ({ room, spreads: openSpreads(s.tarotRooms, room) }));
  return (
    <div className="space-y-20">
      <header><h1 className="font-display text-[clamp(2.6rem,10vw,4.4rem)] leading-[0.95]">{t("lib.title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lib.lead")}</p></header>
      {f.cardDome !== false && <section id="dome" className="scroll-mt-24"><SiteDeck><CardDome app /></SiteDeck></section>}
      {f.appMinor !== false && <section id="minor" className="scroll-mt-24"><SiteDeck><AppMinor cards={cards} lang={lang} /></SiteDeck></section>}
      {rooms.length > 0 && <section id="spreads" className="scroll-mt-24"><h2 className={H2}>{t("lib.spreads")}</h2><p className={P}>{t("lib.spreadsText")}</p><SpreadBook app rooms={rooms} /></section>}
      <section id="together" className="scroll-mt-24"><h2 className={H2}>{t("lib.together")}</h2><p className={P}>{t("lib.togetherText")}</p><PairFinder pairs={both.pairs} />
        <h3 className="mt-12 font-display text-[1.8rem]">{t("lib.numbers")}</h3><dl className="mt-3">{both.ranks.map(([n, x]) => <div key={n} className="grid grid-cols-[2.4rem_minmax(0,1fr)] gap-3 border-t border-current/15 py-3.5"><dt className="font-display text-[1.5rem] leading-none text-gold">{n}</dt><dd className="text-[16.5px] leading-relaxed">{x}</dd></div>)}</dl></section>
      <section id="symbols" className="scroll-mt-24"><h2 className={H2}>{t("lib.symbols")}</h2><p className={P}>{t("lib.symbolsText")}</p><SymbolList list={SYMBOLS.map((x) => ({ id: x.id, cards: x.cards, name: x.name[lang], text: x.text[lang] }))} /></section>
      <section id="history" className="scroll-mt-24"><h2 className={H2}>{t("lib.history")}</h2><ol className="mt-6">{HISTORY.map((h) => <li key={h.title.en} className="border-t border-current/15 py-6"><p className="text-[16px] text-gold">{h.year[lang]}</p><h3 className="mt-1 font-display text-[1.6rem] leading-tight">{h.title[lang]}</h3><p className="mt-2 text-[16.5px] leading-relaxed opacity-85">{h.text[lang]}</p></li>)}</ol></section>
      {f.learnCard !== false && <section id="learn" className="scroll-mt-24"><LearnCard /></section>}
      <section id="words" className="scroll-mt-24"><h2 className={H2}>{t("lib.words")}</h2><dl className="mt-6">{WORDS.map((w) => <div key={w.name.en} className="border-t border-current/15 py-5"><dt className="font-display text-[1.45rem] leading-tight">{w.name[lang]}</dt><dd className="mt-1.5 text-[16.5px] leading-relaxed opacity-85">{w.text[lang]}</dd></div>)}</dl></section>
      <RoomLinks app here="library" couture={couture} library />
    </div>
  );
}
