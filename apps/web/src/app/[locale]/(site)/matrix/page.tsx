import { DayPoint } from "@/components/matrix-deep/DayPoint";
import { arcanumFace } from "@/lib/tarot";
import { pageMeta } from "@/lib/page-meta";
import { MatrixTree } from "@/components/matrix/MatrixTree";
import { MatrixPoster } from "@/components/matrix/MatrixPoster";
import { KindMatrix } from "@/components/matrix/KindMatrix";
import { LoveYear } from "@/components/matrix/LoveYear";
import { getSettings, sectionOn } from "@/lib/settings";
import { MatrixDiary } from "@/components/matrix/MatrixDiary";
import { MatrixLesson } from "@/components/matrix/MatrixLesson";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { ShadowCard } from "@/components/play/ShadowCard";
import { OracleNav } from "@/components/oracle/OracleNav";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Icon } from "@/components/icons/Icon";
import { MatrixExperience } from "@/components/matrix/MatrixExperience";
import { SideProvider } from "@/components/matrix/Side";
import { Link } from "@/i18n/navigation";
import { ArcanaRibbon } from "@/components/matrix/ArcanaRibbon";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages, PURPOSE_KEYS } from "@/lib/site-media";
import Image from "next/image";
import { MatrixCompat } from "@/components/matrix/MatrixCompat";
import { TwelveMonths } from "@/components/mine/TwelveMonths";
import { YearArcanum } from "@/components/matrix/YearArcanum";
import { MatrixPro } from "@/components/matrix/MatrixPro";
import { getUiMedia } from "@/lib/site-media";
import { SheetLinks } from "@/components/sheet/SheetLinks";
import { pageOn } from "@/lib/places";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Matrix" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function MatrixPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("matrix"))) notFound();
  const t = await getTranslations("Matrix");
  const imgs = await getSiteImages();
  const heroImg = imgs.pages;
  const tr = await getTranslations("Readings");
  const te = await getTranslations("Energy");
  const pro = await sectionOn("matrixPro");
  const tn = await getTranslations("PageNav");
  const f = (await getSettings("matrix")).features;
  const uiNum = await getUiMedia(), set = await getSettings("matrix"), room = set.readingRooms.matrix, coutureOn = pageOn("/matrix/couture", f, set.placeOff), classic = room.classic.on ? { cfg: room.classic, wear: room.couture.on ? room.couture : undefined, other: coutureOn && room.couture.on, gates: set.appPlans.gates, below: f.twelveMonths !== false ? "#months" : undefined } : undefined;
  const questions = f.matrixDiary !== false;
  const chapters = ([["calc", true], ["pro", pro], ["lesson", f.matrixLesson !== false], ["questions", questions], ["year", true], ["months", f.twelveMonths !== false], ["love", f.loveYear !== false], ["pair", true], ["kind", f.kindMatrix !== false], ["tree", f.matrixTree !== false], ["shadow", f.shadowCard !== false], ["poster", f.matrixPoster !== false], ["energies", await sectionOn("energies")], ["lines", true]] as [string, boolean][]).filter(([, on]) => on).map(([id]) => ({ id, label: tn(id) }));
  return (
    <SideProvider wear={room.couture.points}>
      <PageHero page="matrix" image={heroImg.matrix} align="center" kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")}>
        <a href="#calc" className={heroBtn}>{t("calculate")}</a>
        <a href="#pair" className={heroBtnGhost}>{t("pairCta")}</a>
        {pro && <a href="#pro" className={heroBtnGhost}>{t("proCta")}</a>}
      </PageHero>
      <OracleNav current="/matrix" />
      {f.pageNav !== false && <SignChapterNav items={chapters} />}
      <ArcanaRibbon locale={locale} className="mt-10" mobileArrows={(await getSettings("matrix")).floatDock.ribbonArrows} />
      {f.dayPoint !== false && <div className="mx-auto max-w-[1440px] hov-x pt-10 empty:hidden"><SiteDeck><DayPoint /></SiteDeck></div>}
      <section id="calc" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-8">
        <Suspense>
          <MatrixExperience sheet={classic} />
        </Suspense>
      </section>
      {pro && (
        <section id="pro" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <MatrixPro />
        </section>
      )}
      {f.matrixLesson !== false && <section id="lesson" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><MatrixLesson /></section>}
      {questions && <section id="questions" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><MatrixDiary /></section>}
      <section id="year" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <YearArcanum cover={(await getUiMedia())["decor.year"]} />
      </section>
      {f.twelveMonths !== false && <section id="months" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><SiteDeck><TwelveMonths /></SiteDeck></section>}
      <section className="mx-auto mt-28 grid max-w-[1440px] grid-cols-1 gap-6 hov-x md:grid-cols-3">
        {(["how", "cards", "deep"] as const).map((k, i) => (
          <div key={k} className="border-t border-hairline pt-6" data-reveal="rise" style={{ ["--rd" as string]: `${i * 100}ms` }}>
            <p className="font-mono text-[11px] tracking-[0.24em] text-gold">0{i + 1}</p>
            <h2 className="mt-4 font-display text-2xl">{t(`about.${k}.title`)}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t(`about.${k}.text`)}</p>
          </div>
        ))}
      </section>
      {(await getSettings("matrix")).features.loveYear !== false && (
        <section id="love" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <LoveYear />
        </section>
      )}
      {/* Two dates, one Matrix */}
      <section id="pair" className="mx-auto mt-28 max-w-[1440px] scroll-mt-32 hov-x">
        <MatrixCompat />
      </section>

      {/* The 22 energies, each with its own page (Admin › Oracle › Energies). */}
      {f.kindMatrix !== false && <section id="kind" className="mx-auto mt-24 max-w-[1440px] scroll-mt-32 hov-x"><KindMatrix /></section>}
      {f.matrixTree !== false && <section id="tree" className="mx-auto mt-28 max-w-[1440px] scroll-mt-32 hov-x"><MatrixTree /></section>}
      {f.shadowCard !== false && <section id="shadow" className="mx-auto mt-28 max-w-[1440px] scroll-mt-32 hov-x"><ShadowCard /></section>}
      {f.matrixPoster !== false && <section id="poster" className="mx-auto mt-28 max-w-[1440px] scroll-mt-32 hov-x"><MatrixPoster /></section>}
      {(await sectionOn("energies")) && (
        <section id="energies" className="mx-auto mt-24 max-w-[1440px] scroll-mt-32 hov-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{te("kicker")}</p>
              <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3rem)] leading-none">{te("idxTitle")}</h2>
            </div>
            <Link href="/matrix/energy" className="inline-flex min-h-11 items-center gap-2 text-[11px] tracking-[0.2em] uppercase hover:text-gold">{te("all")}<Icon name="arrow" className="h-4 w-4" /></Link>
          </div>
          <div className="hov-scroll-x mt-6 flex gap-2 pb-2">
            {Array.from({ length: 22 }, (_, i) => i + 1).map((x) => (
              <Link key={x} href={`/matrix/energy/${x}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-hairline font-display text-xl transition hover:border-gold hover:bg-gold hover:text-bg">{x}</Link>
            ))}
          </div>
        </section>
      )}

      {/* The seven lines of purpose, each with its picture (Admin › Images › Destiny lines). */}
      <section id="lines" className="mt-28 scroll-mt-32 bg-[#0C0B0D] py-20 text-[#EDE6DA] md:py-28">
        <div className="mx-auto max-w-[1440px] hov-x">
          <div className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase" data-reveal="rise">{t("linesKicker")}</p>
              <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.02em]" data-reveal="rise">{t("linesTitle")}</h2>
            </div>
            <p className="text-[15px] leading-relaxed text-[#EDE6DA]/70 md:col-span-5" data-reveal="rise">{t("linesLead")}</p>
          </div>
          <div className="hov-bleed hov-x mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 lg:gap-5">
            {PURPOSE_KEYS.map((k, i) => (
              <article key={k} className={`group relative w-[72vw] shrink-0 snap-start overflow-hidden bg-black sm:w-[46vw] md:w-auto ${i === 0 ? "md:col-span-2 md:row-span-2" : ""}`} data-reveal="rise" style={{ ["--rd" as string]: `${i * 70}ms` }}>
                <div className={`relative ${i === 0 ? "aspect-[4/5] md:aspect-auto md:h-full md:min-h-[520px]" : "aspect-[4/5]"}`}>
                  <Image src={imgs.purposes[k]} alt="" fill sizes="(min-width: 768px) 25vw, 72vw" className="object-cover opacity-80 transition-transform duration-[1400ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                    <p className="font-mono text-[11px] tracking-[0.24em] text-[#C9A46A]">0{i + 1}</p>
                    <h3 className={`mt-2 font-display leading-tight ${i === 0 ? "text-3xl md:text-4xl" : "text-xl"}`}>{tr(`purposes.${k}.title`)}</h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#EDE6DA]/70">{tr(`purposes.${k}.text`)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-6" data-reveal="rise">
            <Link href="/readings?kind=matrix#reading-matrix" className={heroBtn}>{t("linesCta")}</Link>
            <p className="max-w-md text-sm text-[#EDE6DA]/55">{t("linesNote")}</p>
          </div>
        </div>
      </section>
      <div className="mx-auto mt-16 flex max-w-[1440px] flex-wrap gap-4 hov-x">
        <Link href="/tarot" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg"><Icon name="tarot" className="h-4 w-4" /> {t("toTarot")}</Link>
        <Link href="/numerology" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg"><Icon name="numerology" className="h-4 w-4" /> {t("toNumerology")}</Link>
      </div>
      <section className="mx-auto max-w-[1440px] hov-x pt-20"><SheetLinks list={[...(coutureOn ? ["matC" as const] : []), "num"]} img={{ matC: arcanumFace(3), num: uiNum["number.7"] }} /></section>
      <HubTiles hub="numbers" here={"/matrix"} />
    </SideProvider>
  );
}
