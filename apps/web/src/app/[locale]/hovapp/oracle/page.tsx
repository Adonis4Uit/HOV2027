import { LiveDoor } from "@/components/live/LiveDoor";
import { RoomDoor } from "@/components/tarot-room/RoomDoor";
import { RoomLinks } from "@/components/tarot-room/LibraryParts";
import { HashMove } from "@/components/tarot-room/HashMove";
import { pageOn } from "@/lib/places";
import { AskCard } from "@/components/tarot/AskCard";
import { MatrixDiary } from "@/components/matrix/MatrixDiary";
import { MatrixLesson } from "@/components/matrix/MatrixLesson";
import { cardTalk } from "@/lib/card-talk";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppRelated } from "@/components/hovapp/AppExplore";
import { AroundNumbers } from "@/components/numerology/AroundNumbers";
import { ScratchMoon } from "@/components/oracle/ScratchMoon";
import { SkyDice } from "@/components/oracle/SkyDice";
import { CardDome } from "@/components/tarot/CardDome";
import { MatrixPoster } from "@/components/matrix/MatrixPoster";
import { KindMatrix } from "@/components/matrix/KindMatrix";
import { GoodDates } from "@/components/numerology/GoodDates";
import { NameChange } from "@/components/numerology/NameChange";
import { CourseDoor } from "@/components/numerology/CourseDoor";
import { NineSteps } from "@/components/numerology/NineSteps";
import { LifePeaks } from "@/components/numerology/LifePeaks";
import { TwoCards } from "@/components/tarot/TwoCards";
import { ThemeSpreads } from "@/components/tarot/ThemeSpreads";
import { AppMinor } from "@/components/hovapp/AppMinor";
import { minorSheets } from "@/lib/minor-server";
import { pickLang } from "@/lib/tarot";
import { AppTarot } from "@/components/hovapp/AppUnlocks";
import { AppMatrixChapters } from "@/components/hovapp/AppMatrixChapters";
import { MatrixPro } from "@/components/matrix/MatrixPro";
import { SideProvider } from "@/components/matrix/Side";
import { AngelHours } from "@/components/numerology/AngelHours";
import { sectionOn } from "@/lib/settings";
import { NumerologyExperience } from "@/components/matrix/NumerologyExperience";
import { YesNo } from "@/components/tarot/TarotExtras";
import { TarotDoors } from "@/components/mine/Doors";
import { RightQuestion } from "@/components/mine/RightQuestion";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

/** HOV app › Oracle: tarot, yes/no, Destiny Matrix and numerology, one under the other with quick jumps. */
export default async function AppOracle({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, ui, { signs }, settings] = await Promise.all([getTranslations("HovApp.oracle"), getUiMedia(), signNames(), getSettings("app-oracle")]);
  const [pro, angel] = await Promise.all([sectionOn("matrixPro"), sectionOn("angelHours")]);
  const couture = settings.sections.tarot && pageOn("/hovapp/couture", settings.features, settings.placeOff), library = settings.sections.tarot && pageOn("/hovapp/library", settings.features, settings.placeOff);
  const slot = (a: "number" | "matrix") => { const r = settings.readingRooms[a]; return r.classic.on ? { cfg: r.classic, wear: r.couture.on ? r.couture : undefined, other: r.couture.on && pageOn(a === "number" ? "/hovapp/numbers-couture" : "/hovapp/matrix-couture", settings.features, settings.placeOff), gates: settings.appPlans.gates, app: true } : undefined; };
  const minor = !library && settings.features.appMinor !== false && settings.sections.tarot;
  const themes = !couture && settings.features.themeSpreads !== false && settings.sections.tarot, two = !couture && settings.features.twoCards !== false && settings.sections.tarot, around = settings.features.aroundNumbers !== false && settings.sections.numerology, peaks = settings.features.lifePeaks !== false && settings.sections.numerology;
  const ask = settings.features.askCard !== false && settings.sections.tarot, lesson = settings.features.matrixLesson !== false && settings.sections.matrix, questions = settings.features.matrixDiary !== false && settings.sections.matrix;
  const scratch = settings.features.scratchMoon !== false, yes = settings.features.yesNo !== false;
  const steps = settings.features.nineSteps !== false && settings.sections.numerology;
  const change = settings.features.nameChange !== false && settings.sections.numerology, course = settings.features.numbersCourse !== false && settings.sections.numerology;
  const dome = !library && settings.features.cardDome !== false && settings.sections.tarot, poster = settings.features.matrixPoster !== false && settings.sections.matrix;
  const dice = settings.features.skyDice !== false, dates = settings.features.goodDates !== false && settings.sections.numerology, kind = settings.features.kindMatrix !== false && settings.sections.matrix;
  const question = settings.features.rightQuestion !== false && settings.sections.tarot, doors = settings.sections.tarot && (settings.features.seasonSpread !== false || settings.features.cameTrue !== false);
  const parts = [...(question ? ["question"] : []), "tarot", ...(dome ? ["dome"] : []), ...(scratch ? ["scratch"] : []), ...(themes ? ["themes"] : []), ...(two ? ["two"] : []), ...(ask ? ["ask"] : []), ...(minor ? ["minor"] : []), ...(yes ? ["yesno"] : []), ...(dice ? ["dice"] : []), "matrix", ...(pro ? ["pro"] : []), ...(lesson ? ["lesson"] : []), ...(questions ? ["questions"] : []), ...(kind ? ["kind"] : []), ...(poster ? ["poster"] : []), "numbers", ...(change ? ["change"] : []), ...(peaks ? ["peaks"] : []), ...(steps ? ["steps"] : []), ...(dates ? ["dates"] : []), ...(around ? ["around"] : []), ...(angel ? ["angel"] : [])] as ("tarot" | "scratch" | "steps" | "themes" | "dice" | "dates" | "kind" | "change" | "two" | "peaks" | "around" | "minor" | "yesno" | "matrix" | "pro" | "numbers" | "angel")[];
  return (
    <div className="space-y-12 [&>section+section]:relative [&>section+section]:border-t [&>section+section]:border-white/10 [&>section+section]:pt-12 [&>section+section]:before:absolute [&>section+section]:before:-top-[5px] [&>section+section]:before:left-1/2 [&>section+section]:before:h-2.5 [&>section+section]:before:w-2.5 [&>section+section]:before:-translate-x-1/2 [&>section+section]:before:rotate-45 [&>section+section]:before:border [&>section+section]:before:border-[color:var(--app-gold)]/60 [&>section+section]:before:bg-[color:var(--app-bg)] [&>section+section]:before:content-['']">
      <HashMove to={{ ...(couture ? { themes: "/hovapp/couture#themes", two: "/hovapp/couture#two" } : {}), ...(library ? { dome: "/hovapp/library#dome", minor: "/hovapp/library#minor" } : {}) }} />
      <header className="text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("title")}</h1>
      </header>
      <nav className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 -mx-5 flex gap-2 overflow-x-auto bg-[color:var(--app-bg)]/80 px-5 py-3 backdrop-blur [scrollbar-width:none]">
        {parts.map((k) => <a key={k} href={`#${k}`} className="shrink-0 rounded-full border border-white/15 px-4 py-2 text-[11px] tracking-[0.16em] uppercase hover:border-[color:var(--app-gold)]">{t(`nav.${k}`)}</a>)}
      </nav>
      {question && <section id="question" className="scroll-mt-32"><RightQuestion app to="#tarot" /></section>}
      <section id="tarot" className="scroll-mt-32">
        <h2 className="mb-4 font-display text-3xl">{t("nav.tarot")}</h2>
        <div className="mb-8"><LiveDoor app /></div>
        <RoomDoor app room="classic" rooms={settings.tarotRooms} gates={settings.appPlans.gates} signs={signs} image={settings.tarotRooms.classic.image || undefined} className="mb-10" />
        {!couture && <AppTarot signs={signs} cost={settings.appPlans.costs.tarot} />}
        {doors && <TarotDoors app className="mt-8" />}
        {(couture || library) && <div className="mt-8"><RoomLinks app here="classic" couture={couture} library={library} /></div>}
      </section>
      {dome && <section id="dome" className="scroll-mt-32"><SiteDeck><CardDome app /></SiteDeck></section>}
      {scratch && <section id="scratch" className="scroll-mt-32"><ScratchMoon /></section>}
      {themes && <section id="themes" className="scroll-mt-32"><ThemeSpreads /></section>}
      {two && <section id="two" className="scroll-mt-32"><TwoCards /></section>}
      {ask && <section id="ask" className="scroll-mt-32"><AskCard talk={await cardTalk(locale)} /></section>}
      {minor && <section id="minor" className="scroll-mt-32"><SiteDeck><AppMinor cards={await minorSheets(pickLang(locale))} lang={pickLang(locale)} /></SiteDeck></section>}
      {yes && <section id="yesno" className="scroll-mt-32"><YesNo cover={ui["decor.pendulum"]} /></section>}
      {dice && <section id="dice" className="scroll-mt-32"><SkyDice /></section>}
      <section id="matrix" className="scroll-mt-32">
        <h2 className="mb-4 font-display text-3xl">{t("nav.matrix")}</h2>
        <SideProvider wear={settings.readingRooms.matrix.couture.points}><AppMatrixChapters cost={settings.appPlans.costs.matrix} sheet={slot("matrix")} /></SideProvider>
      </section>
      {pro && <section id="pro" className="scroll-mt-32"><MatrixPro reportHref="/hovapp/oracle#matrix" /></section>}
      {lesson && <section id="lesson" className="scroll-mt-32"><MatrixLesson app /></section>}
      {questions && <section id="questions" className="scroll-mt-32"><MatrixDiary app /></section>}
      {kind && <section id="kind" className="scroll-mt-32"><KindMatrix app /></section>}
      {poster && <section id="poster" className="scroll-mt-32"><MatrixPoster /></section>}
      <section id="numbers" className="scroll-mt-32">
        <h2 className="mb-4 font-display text-3xl">{t("nav.numbers")}</h2>
        <Suspense><SideProvider wear={settings.readingRooms.number.couture.points}><NumerologyExperience signNames={signs} sheet={slot("number")} /></SideProvider></Suspense>
      </section>
      {course && <CourseDoor app />}
      {change && <section id="change" className="scroll-mt-32"><NameChange /></section>}
      {peaks && <section id="peaks" className="scroll-mt-32"><LifePeaks /></section>}
      {steps && <section id="steps" className="scroll-mt-32"><NineSteps /></section>}
      {dates && <section id="dates" className="scroll-mt-32"><GoodDates /></section>}
      {around && <section id="around" className="scroll-mt-32"><AroundNumbers /></section>}
      {angel && <section id="angel" className="scroll-mt-32"><AngelHours /></section>}
      <AppRelated cats={["oracle"]} here="/hovapp/oracle" />
    </div>
  );
}
