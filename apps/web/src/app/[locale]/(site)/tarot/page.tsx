import { pageMeta } from "@/lib/page-meta";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { getDecks } from "@/lib/decks";
import { getSettings } from "@/lib/settings";
import { MinorGallery } from "@/components/tarot/MinorGallery";
import { SUITS, type Suit } from "@/lib/minor";
import { minorFaces } from "@/lib/minor-server";
import { pickLang } from "@/lib/tarot";
import { sectionOn } from "@/lib/settings";
import { CardDome } from "@/components/tarot/CardDome";
import { CardPuzzle } from "@/components/play/CardPuzzle";
import { DeckCompare } from "@/components/play/DeckCompare";
import { Labyrinth } from "@/components/play/Labyrinth";
import { NightSpread } from "@/components/play/NightSpread";
import { LearnCard } from "@/components/play/LearnCard";
import { ScratchMoon } from "@/components/oracle/ScratchMoon";
import { TwoCards } from "@/components/tarot/TwoCards";
import { ThemeSpreads } from "@/components/tarot/ThemeSpreads";
import { AskCard } from "@/components/tarot/AskCard";
import { cardTalk } from "@/lib/card-talk";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArcanaGallery } from "@/components/matrix/DeckBits";
import { TarotDeck } from "@/components/matrix/TarotDeck";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { TarotDoors } from "@/components/mine/Doors";
import { RightQuestion } from "@/components/mine/RightQuestion";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";
import { CardOfWeek, YesNo } from "@/components/tarot/TarotExtras";
import { CelticCross } from "@/components/tarot/CelticCross";
import { getUiMedia } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Tarot" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function TarotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("tarot"))) notFound();
  const t = await getTranslations("Tarot");
  const { signs } = await signNames();
  const uiT = await getUiMedia();
  const tg = await getTranslations("TarotGuide");
  const heroImg = (await getSiteImages()).pages;
  const ta = await getTranslations("ArcanumPage");
  const tmi = await getTranslations("MinorArcana");
  const tn = await getTranslations("PageNav");
  const f = (await getSettings("tarot")).features, themes = f.themeSpreads !== false, two = f.twoCards !== false, scratch = f.scratchMoon !== false, dome = f.cardDome !== false, learn = f.learnCard !== false, puzzle = f.cardPuzzle !== false, compare = f.deckCompare !== false && (await getDecks()).filter((d) => d.active).length > 1;
  return (
    <>
      <PageHero page="tarot" image={heroImg.tarot} align="center" kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-16">
        <Link href="/matrix" className={heroBtnGhost}>{t("toMatrix")} →</Link>
      </PageHero>
      <OracleNav current="/tarot" />
      {(await getSettings("tarot")).features.pageNav !== false && <SignChapterNav items={["daily", ...(f.rightQuestion !== false ? ["question"] : []), ...(f.askCard !== false ? ["ask"] : []), "table", ...(learn ? ["learn"] : []), ...(dome ? ["dome"] : []), ...(scratch ? ["scratch"] : []), ...(f.yesNo !== false ? ["yesno"] : []), ...(f.labyrinth !== false ? ["labyrinth"] : []), "week", ...(themes ? ["themes"] : []), ...(two ? ["two"] : []), ...(f.nightSpread !== false ? ["night"] : []), ...(puzzle ? ["puzzle"] : []), "arcana", ...(compare ? ["compare"] : []), "minor", "celtic-cross", "spreads"].map((id) => ({ id, label: tn(id) }))} />}
      <TarotDeck signs={signs} before={f.rightQuestion !== false ? <section id="question" className="mx-auto max-w-[1200px] scroll-mt-32 hov-x pb-20 md:pb-28"><RightQuestion /></section> : null} />
      {(f.seasonSpread !== false || f.cameTrue !== false) && <section className="mx-auto max-w-[1440px] hov-x pt-14 md:pt-20"><TarotDoors /></section>}
      {f.askCard !== false && <section id="ask" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><AskCard talk={await cardTalk(locale)} /></section>}

      {learn && <section id="learn" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><LearnCard /></section>}
      {dome && <section id="dome" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><SiteDeck><CardDome /></SiteDeck></section>}
      {scratch && <section id="scratch" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><ScratchMoon /></section>}
      {f.yesNo !== false && <section id="yesno" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <YesNo cover={uiT["decor.pendulum"]} />
      </section>}
      {f.labyrinth !== false && <section id="labyrinth" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><Labyrinth /></section>}
      <section id="week" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-16 md:pt-20">
        <CardOfWeek signs={signs} />
      </section>
      {themes && <section id="themes" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><ThemeSpreads /></section>}
      {two && <section id="two" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><TwoCards /></section>}
      {f.nightSpread !== false && <section id="night" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><NightSpread /></section>}
      {puzzle && <section id="puzzle" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><CardPuzzle /></section>}
      {/* The 22 major arcana, each with its own page */}
      <section id="arcana" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{ta("galleryKicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{ta("all")}</h2>
        <ArcanaGallery />
      </section>
      {compare && <section id="compare" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><DeckCompare /></section>}
      {/* The 56 minor arcana by suit, each with its own page */}
      <section id="minor" className="hov-x mx-auto max-w-[1440px] scroll-mt-32 pt-20 md:pt-28">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tmi("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{tmi("all")}</h2>
        <p className="mt-4 mb-8 max-w-2xl text-[15px] leading-relaxed text-muted">{tmi("lead")}</p>
        <SiteDeck><MinorGallery cards={await minorFaces(pickLang(locale))} lang={pickLang(locale)} lead={Object.fromEntries(SUITS.map((s) => [s, tmi(`suit.${s}`)])) as Record<Suit, string>} /></SiteDeck>
      </section>

      <section id="celtic-cross" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <SiteDeck><CelticCross /></SiteDeck>
      </section>


      {/* How the house reads: three spreads */}
      <section id="spreads" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28 md:pb-10">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tg("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{tg("title")}</h2>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{tg("lead")}</p>
        <div className="mt-12 grid gap-5 md:grid-cols-3" data-stagger>
          {(tg.raw("spreads") as { name: string; cards: string[]; text: string }[]).map((sp, i) => (
            <div key={sp.name} className="group relative overflow-hidden border border-hairline p-7 transition-colors hover:border-gold" style={{ ["--i" as string]: i }}>
              <div className="flex h-28 items-end justify-center gap-2">
                {sp.cards.map((c, k) => (
                  <span key={k} className="relative flex h-24 w-16 items-end justify-center rounded-md border border-gold/40 bg-gradient-to-b from-[#3B2A3F] to-[#0C0B0D] pb-2 text-[8px] tracking-[0.12em] text-[#EDE6DA]/80 uppercase shadow-lg transition-transform duration-500 group-hover:-translate-y-2" style={{ transform: `rotate(${(k - (sp.cards.length - 1) / 2) * 6}deg)`, transitionDelay: `${k * 60}ms` }}>
                    <span className="absolute top-2 font-display text-lg text-[#C9A46A]">✦</span>
                    {c}
                  </span>
                ))}
              </div>
              <p className="mt-6 font-mono text-[10px] tracking-[0.3em] text-gold">0{i + 1}</p>
              <h3 className="mt-2 font-display text-2xl">{sp.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{sp.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 grid gap-6 border-t border-hairline pt-10 md:grid-cols-3">
          {(tg.raw("tips") as string[]).map((x, i) => (
            <p key={i} className="flex gap-3 text-[15px] leading-relaxed"><span className="font-mono text-[11px] text-gold">0{i + 1}</span>{x}</p>
          ))}
        </div>
      </section>
      <HubTiles hub="numbers" here={"/tarot"} />
    </>
  );
}
