import { pageMeta } from "@/lib/page-meta";
import { MissingNumbers } from "@/components/play/MissingNumbers";
import { NameStars } from "@/components/play/NameStars";
import { SigilMaker } from "@/components/play/SigilMaker";
import { sectionOn } from "@/lib/settings";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { NumerologyExperience } from "@/components/matrix/NumerologyExperience";
import { SideProvider } from "@/components/matrix/Side";
import { numDeepIn } from "@/lib/brain/number-deep";
import { AngelHours } from "@/components/numerology/AngelHours";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import Image from "next/image";
import { LetterGrid } from "@/components/numerology/LetterGrid";
import { PythagorasSquare } from "@/components/numerology/PythagorasSquare";
import { dayNumber, NUMBER_PLANET } from "@/lib/numerology";
import { getOracleHelpers } from "@/lib/oracle";
import { arcanumFace, pickLang } from "@/lib/tarot";
import { AroundNumbers } from "@/components/numerology/AroundNumbers";
import { GoodDates } from "@/components/numerology/GoodDates";
import { NineSteps } from "@/components/numerology/NineSteps";
import { LifePeaks } from "@/components/numerology/LifePeaks";
import { NameNumber } from "@/components/numerology/NameNumber";
import { getSettings } from "@/lib/settings";
import { SheetLinks } from "@/components/sheet/SheetLinks";
import { pageOn } from "@/lib/places";
import { NameChange } from "@/components/numerology/NameChange";
import { CourseDoor } from "@/components/numerology/CourseDoor";
import { Cycles, NumberCompat } from "@/components/numerology/Cycles";
import { CoupleNumbers } from "@/components/numerology/CoupleNumbers";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Numerology" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function NumerologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("numerology"))) notFound();
  const t = await getTranslations("Numerology");
  const ts = await getTranslations("Signs");
  const heroImg = (await getSiteImages()).pages;
  const ui = await getUiMedia();
  const tx = await getTranslations("NumerologyMore");
  const fmt = await getFormatter();
  const lang = pickLang(locale);
  const { meaning } = await getOracleHelpers();
  const today = dayNumber();
  const tn = await getTranslations("PageNav");
  const f = (await getSettings("numerology")).features;
  const set = await getSettings("numerology"), room = set.readingRooms.number, coutureOn = pageOn("/numerology/couture", f, set.placeOff), classic = room.classic.on ? { cfg: room.classic, wear: room.couture.on ? room.couture : undefined, other: coutureOn && room.couture.on, gates: set.appPlans.gates } : undefined;
  const chapters = ([["numbers", true], ["angel", await sectionOn("angelHours")], ["name", f.nameNumber !== false], ["change", f.nameChange !== false], ["missing", f.missingNumbers !== false], ["around", f.aroundNumbers !== false], ["peaks", f.lifePeaks !== false], ["steps", f.nineSteps !== false], ["dates", f.goodDates !== false], ["couple", true], ["square", true], ["stars", f.nameStars !== false], ["sigil", f.sigilMaker !== false]] as [string, boolean][]).filter(([, on]) => on).map(([id]) => ({ id, label: tn(id) }));
  const todayMeaning = meaning(today), todayStep = (await numDeepIn(lang, [], ["step"])).n[today]?.step ?? "";
  return (
    <>
      <PageHero page="numerology" image={heroImg.numerology} align="center" kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-14" />
      <OracleNav current="/numerology" />
      {f.pageNav !== false && <SignChapterNav items={chapters} />}
      <section id="numbers" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-10">
        <Suspense>
          <SideProvider wear={room.couture.points}><NumerologyExperience signNames={Object.fromEntries(SIGNS.map((s) => [s, ts(s)]))} sheet={classic} /></SideProvider>
        </Suspense>
      </section>

      {(await sectionOn("angelHours")) && (
        <section id="angel" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24">
          <AngelHours />
        </section>
      )}

      {/* Number of the day */}
      <section className="mt-28 bg-[#0C0B0D] text-[#EDE6DA]">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 hov-x py-20 md:grid-cols-[auto_1fr] md:py-24">
          <span className="relative mx-auto block h-44 w-44 animate-[hov-float_7s_ease-in-out_infinite] drop-shadow-[0_14px_40px_rgba(201,164,106,.35)] md:h-56 md:w-56">
            {ui[`number.${today}`] && <Image src={ui[`number.${today}`]!} alt={String(today)} fill sizes="224px" className="object-contain" />}
          </span>
          <div>
            <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{tx("dayKicker")} · {fmt.dateTime(new Date(), { day: "numeric", month: "long" })}</p>
            <h2 className="mt-4 font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.95]">{tx("dayTitle", { n: today })} · <em className="text-[#C9A46A]">{todayMeaning.title[lang]}</em></h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#EDE6DA]/70">{todayMeaning.essence[lang]}</p>
            <p className="mt-3 max-w-xl font-display text-xl italic">{todayStep}</p>
          </div>
        </div>
      </section>

      {(await getSettings("numerology")).features.nameNumber !== false && <section id="name" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><NameNumber /></section>}

      {f.nameChange !== false && <section id="change" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><NameChange /></section>}

      {f.numbersCourse !== false && <CourseDoor />}

      {f.missingNumbers !== false && <section id="missing" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><MissingNumbers /></section>}

      {f.aroundNumbers !== false && <section id="around" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><AroundNumbers /></section>}

      {f.lifePeaks !== false && <section id="peaks" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><LifePeaks /></section>}

      {/* The letters */}
      <section className="mx-auto max-w-[1440px] hov-x pt-24 md:pt-32">
        <Cycles />
      </section>
      <section className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-20">
        <NumberCompat />
      </section>
      {f.nineSteps !== false && <section id="steps" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><NineSteps /></section>}
      {f.goodDates !== false && <section id="dates" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><GoodDates /></section>}
      <section id="couple" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-16 md:pt-20">
        <CoupleNumbers />
      </section>
      <section id="square" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32">
        <PythagorasSquare />
      </section>

      <section className="mx-auto max-w-[1440px] hov-x pt-24 md:pt-32">
        <LetterGrid labels={{ kicker: tx("gridKicker"), title: tx("gridTitle"), lead: tx("gridLead"), ph: tx("gridPh"), total: tx("gridTotal"), vowels: tx("gridVowels"), consonants: tx("gridConsonants") }} />
      </section>

      {f.nameStars !== false && <section id="stars" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><NameStars /></section>}
      {f.sigilMaker !== false && <section id="sigil" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32"><SigilMaker /></section>}

      {/* Master numbers and the nine */}
      <section className="mx-auto max-w-[1440px] hov-x pt-24 md:pt-32 md:pb-10">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tx("allKicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{tx("allTitle")}</h2>
        <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-4" data-stagger>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33].map((n, i) => {
            const m = meaning(n);
            return (
              <div key={n} className={`group relative min-w-0 bg-bg p-4 sm:p-6 transition-colors hover:bg-surface ${n > 9 ? "bg-gradient-to-br from-gold/[0.08] to-transparent" : ""}`} style={{ ["--i" as string]: i }}>
                <span className="relative block h-20 w-20 transition-transform duration-700 group-hover:rotate-[10deg] group-hover:scale-110">
                  {ui[`number.${n}`] && <Image src={ui[`number.${n}`]!} alt={String(n)} fill sizes="80px" className="object-contain" />}
                </span>
                <p className="mt-4 text-[11px] tracking-[0.19em] text-gold uppercase">{n > 9 ? tx("master") : tx("digit")} · {tx(`planet.${NUMBER_PLANET[n] ?? "venus"}` as "planet.venus")}</p>
                <p className="mt-1 font-display text-[1.35rem] leading-tight break-words hyphens-auto sm:text-2xl">{m.title[lang].replace(/\s*\([^)]*\)$/, "")}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{m.essence[lang]}</p>
              </div>
            );
          })}
        </div>
      </section>
      <section className="mx-auto max-w-[1440px] hov-x pt-20"><SheetLinks list={[...(coutureOn ? ["numC" as const] : []), "mat"]} img={{ numC: ui["number.6"], mat: arcanumFace(21) }} /></section>
      <HubTiles hub="numbers" here={"/numerology"} />
    </>
  );
}
