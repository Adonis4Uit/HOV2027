import { Astrolabe } from "@/components/play/Astrolabe";
import { PaletteFan } from "@/components/play/PaletteFan";
import { Pigments } from "@/components/play/Pigments";
import { ColourGame } from "@/components/play/ColourGame";
import { MoonTide } from "@/components/play/MoonTide";
import { SkyMusic } from "@/components/play/SkyMusic";
import { StainedChart } from "@/components/astrology/StainedChart";
import { SignMemory } from "@/components/astrology/SignMemory";
import { SkyDice } from "@/components/oracle/SkyDice";
import { Moon3D } from "@/components/sky/Moon3D";
import { VenusAtlas } from "@/components/sky/VenusAtlas";
import { LabStrip } from "@/components/lab/LabStrip";
import { PlanetaryHour } from "@/components/astrology/PlanetaryHour";
import { HubTiles } from "@/components/ui/HubTiles";
import { SeasonWheel } from "@/components/astrology/SeasonWheel";
import { SkyStageButton } from "@/components/sky/SkyStage";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { OracleNav } from "@/components/oracle/OracleNav";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale, getMessages } from "next-intl/server";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { SIGNS } from "@hov/astro/zodiac";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { HeroBackSlot, PageVideoLayer } from "@/components/ui/PageHero";
import { Orbits } from "@/components/ui/Orbits";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { EmblemWheel } from "@/components/ui/EmblemWheel";
import { MyAstroCard } from "@/components/astrology/MyAstroCard";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { PALETTES } from "@/lib/style";
import type { SectionKey } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { getSiteImages, getUiMedia, ph, type Img } from "@/lib/site-media";
import { BODY_GLYPH, ingresses, moonMonth, retrograde, skyNow } from "@/lib/sky";
import { eclipticLongitude, moonPhase } from "@hov/astro";
import { MoonCalendar } from "@/components/sky/MoonCalendar";
import { SkyDomeButton } from "@/components/sky/SkyDome";
import { AstralClock } from "@/components/sky/AstralClock";
import { SeasonOrbit } from "@/components/sky/SeasonOrbit";
import { VenusStar } from "@/components/sky/VenusStar";
import { venusStarYear } from "@/lib/venus-star";
import { RetroTracker } from "@/components/sky/RetroTracker";
import { EclipseCalendar } from "@/components/sky/EclipseCalendar";
import { nextEclipses } from "@/lib/eclipses";
import { IngressTimeline } from "@/components/sky/IngressTimeline";
import { Armillary } from "@/components/sky/Armillary";
import { ElementQuiz } from "@/components/quiz/ElementQuiz";
import { ARCANA } from "@/lib/tarot";

/** The planets move: refresh the page every hour. */
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Astrology" });
  return { title: t("metaTitle"), description: t("lead") };
}

const TOOLS: { key: SectionKey; href: string; icon: IconName }[] = [
  { key: "venus", href: "/venus", icon: "venus" },
  { key: "calculator", href: "/calculator", icon: "calculator" },
  { key: "matrix", href: "/matrix", icon: "matrix" },
  { key: "tarot", href: "/tarot", icon: "tarot" },
  { key: "numerology", href: "/numerology", icon: "numerology" },
  { key: "readings", href: "/readings", icon: "reading" },
];

export default async function AstrologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const atlas = ((await getMessages()) as unknown as Record<string, unknown>).VenusAtlas;
  const scenes = ((await getMessages()) as unknown as Record<string, unknown>).Scenes as Record<string, unknown>;
  const settings = await getSettings();
  if (!settings.sections.astrology) notFound();
  const t = await getTranslations("Astrology");
  const { signs, signsIn } = await signNames();
  const th = await getTranslations("Horoscope");
  const tpl = await getTranslations("Planets");
  const tho = await getTranslations("Houses");
  const tgl = await getTranslations("Glossary");
  const tbd = await getTranslations("BestDays");
  const tss = await getTranslations("SkyStage");
  const tic = await getTranslations("Icons");
  const tm = await getTranslations("MoonCal");
  const tStyle = await getTranslations("Style");
  const archetypes = Object.fromEntries(SIGNS.map((s) => [s, tStyle(`${s}.archetype`)]));
  const [imgs, ui] = await Promise.all([getSiteImages(), getUiMedia()]);
  const tn = await getTranslations("PageNav");
  const f = settings.features;
  const chapters = ([
    ["sky", true], ["horoscope", settings.lab.horoscope], ["hour", settings.plus.tools.hour], ["clock", f.astralClock !== false], ["seasons", settings.plus.tools.seasons],
    ["moon", true], ["retro", true], ["venus-star", f.venusStar !== false], ["atlas", f.venusAtlas !== false], ["eclipses", true], ["tide", f.moonTide !== false], ["astrolabe", f.astrolabe !== false], ["glass", f.stainedChart !== false], ["music", f.skyMusic !== false], ["dice", f.skyDice !== false], ["quiz", true], ["memory", f.signMemory !== false], ["colours", f.colourGame !== false], ["pigments", f.pigments !== false], ["fan", f.paletteFan !== false], ["tools", TOOLS.some((x) => settings.sections[x.key])],
  ] as [string, boolean][]).filter(([, on]) => on).map(([id]) => ({ id, label: tn(id) }));
  const sky = skyNow();
  const now = new Date();
  const months = [0, 1, 2].map((k) => moonMonth(now.getUTCFullYear() + Math.floor((now.getUTCMonth() + k) / 12), (now.getUTCMonth() + k) % 12));
  const stations = (["Mercury", "Venus", "Mars"] as const).map((b) => retrograde(b, now));
  const nextSigns = ingresses(now);
  const venusLon = Math.round(eclipticLongitude("Venus", now));
  const phases = t.raw("phases") as string[];
  const bodyNames = Object.fromEntries(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Earth"].map((b) => [b, b === "Earth" ? t("earth") : t(`bodies.${b}`)]));
  const tools = TOOLS.filter((x) => settings.sections[x.key]);
  const toolImage: Partial<Record<SectionKey, Img | undefined>> = {
    venus: imgs.looks.libra,
    calculator: imgs.portraits.taurus,
    matrix: ARCANA[16]?.image,
    tarot: ARCANA[2]?.image,
    numerology: imgs.stills.virgo,
    readings: imgs.oracle.scorpio,
  };

  return (
    <>
      {/* ——— Hero ——— */}
      <header className="relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <HeroBackSlot />
        <div aria-hidden className="absolute inset-0 -z-10">
          <Image src={imgs.pages.astrology} alt="" fill preload sizes="100vw" className="hov-kenburns object-cover opacity-45" />
          <PageVideoLayer page="astrology" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/70 to-[#0C0B0D]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-transparent to-transparent" />
        </div>
        <CosmicBackdrop wheel="none" />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-6 hov-x pt-16 pb-16 md:pt-24 md:pb-24">
          <div className="col-span-12 lg:col-span-7">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display hov-h1-cover">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
            <p className="hov-rise mt-8 max-w-xl text-[16px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
            <div className="hov-rise mt-10 flex flex-wrap gap-3 [animation-delay:400ms]">
              {settings.sections.calculator && (
                <Link href="/calculator" className="inline-flex min-h-12 items-center gap-3 bg-[#EDE6DA] px-6 py-2.5 text-[#0C0B0D] transition-colors hover:bg-[#C9A46A] sm:px-8">
                  <Icon name="calculator" className="h-4 w-4 shrink-0" />
                  <span className="flex flex-col items-start leading-tight">
                    <span className="text-[11px] tracking-[0.24em] uppercase">{t("ctaPassport")}</span>
                    <span className="mt-1 font-display text-[13px] normal-case italic tracking-normal opacity-65">{t("ctaPassportSub")}</span>
                  </span>
                </Link>
              )}
              <a href="#sky" className="inline-flex h-12 items-center gap-3 border border-[#EDE6DA]/30 px-8 text-[11px] tracking-[0.24em] uppercase transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A]">
                <Icon name="moon" className="h-4 w-4" /> {t("ctaSky")}
              </a>
            </div>
          </div>
          <div className="col-span-12 text-[#EDE6DA] lg:col-span-5">
            <Orbits className="mx-auto max-w-[720px]" aspect="aspect-[6/5]" label interactive names={bodyNames} labels={{ open: t("sky3d.open"), close: t("sky3d.close"), hint: t("sky3d.hint"), speed: t("sky3d.speed") }} />
          </div>
        </div>
      </header>
      <OracleNav current="/astrology" />
      {settings.features.pageNav !== false && <SignChapterNav items={chapters} />}

      {/* ——— The sky today ——— */}
      <section id="sky" className="scroll-mt-32 border-b border-hairline">
        <div className="mx-auto max-w-[1440px] hov-x py-20 md:py-28">
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 md:col-span-5">
              <p className="flex items-center gap-2 text-[11px] tracking-[0.3em] text-muted uppercase">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-gold" /></span>
                {t("skyKicker")}
              </p>
              <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("skyTitle")}</h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">{t("skyLead")}</p>
              {settings.plus.tools.sky3d && <SkyStageButton label={tss("open")} signs={signs} className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#0F0C16] px-6 text-[11px] tracking-[0.22em] text-[#F3ECE0] uppercase shadow-[0_18px_40px_-20px_rgba(155,107,255,.8)] transition hover:bg-plum" />}
              {settings.features.skyDome !== false && <SkyDomeButton signs={signs} className="mt-3 flex min-h-12 items-center rounded-full border border-hairline px-6 text-[14px] transition-colors hover:border-gold" />}
            </div>
            {/* Moon phase */}
            <div className="col-span-12 flex items-center gap-6 md:col-span-6 md:col-start-7 md:justify-end">
              {ui[`moon.${sky.moon.step}`] ? (
                <span className="relative h-24 w-24 shrink-0 animate-[hov-float_8s_ease-in-out_infinite] drop-shadow-[0_10px_30px_rgba(201,164,106,.35)] md:h-28 md:w-28">
                  <Image src={ui[`moon.${sky.moon.step}`]!} alt="" fill sizes="112px" className="object-contain" />
                </span>
              ) : (
                <MoonDisc angle={sky.moon.angle} />
              )}
              <div>
                <p className="text-[10px] tracking-[0.28em] text-muted uppercase">{t("moonTitle")}</p>
                <p className="mt-2 font-display text-3xl leading-tight">{phases[sky.moon.step]}</p>
                <p className="mt-1 font-mono text-xs text-muted">{t("moonLit", { n: Math.round(sky.moon.illumination * 100) })}</p>
              </div>
            </div>
          </div>

          <ol className="mt-14 grid grid-cols-2 gap-px overflow-hidden border border-hairline bg-hairline lg:grid-cols-4" data-stagger>
            {sky.planets.map((p, i) => (
              <li key={p.body} className={`group relative bg-bg p-4 transition-colors hover:bg-surface sm:p-6 ${i === 0 ? "col-span-2" : ""}`} style={{ ["--i" as string]: i }}>
                <div className="flex items-start justify-between gap-4">
                  {ui[`planet.${p.body.toLowerCase()}`] ? (
                    <span className="relative h-16 w-16 transition-transform duration-700 group-hover:-translate-y-1 group-hover:rotate-6">
                      <Image src={ui[`planet.${p.body.toLowerCase()}`]!} alt={BODY_GLYPH[p.body]} fill sizes="64px" className="object-contain drop-shadow-[0_6px_16px_rgba(201,164,106,.3)]" />
                    </span>
                  ) : (
                    <span className={`font-display text-4xl leading-none ${p.body === "Venus" ? "text-gold" : ""}`}>{BODY_GLYPH[p.body]}{"︎"}</span>
                  )}
                  <Link href={`/venus/${p.sign}`} aria-label={signs[p.sign]} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline transition-transform duration-700 group-hover:rotate-[30deg] sm:h-12 sm:w-12 group-hover:border-gold">
                    <SignGlyph sign={p.sign} large className="h-8 w-8 text-gold" />
                  </Link>
                </div>
                <p className="mt-4 text-[10px] tracking-[0.28em] text-muted uppercase sm:mt-6">{t(`bodies.${p.body}`)}</p>
                <p className="mt-1 font-display text-2xl leading-tight">
                  {signs[p.sign]} <span className="font-mono text-sm text-muted">{p.degree}°{String(p.minutes).padStart(2, "0")}′</span>
                </p>
                {p.retro && <p className="mt-2 inline-block border border-plum/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] text-plum uppercase dark:border-gold/40 dark:text-gold">℞ {t("retro")}</p>}
                <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-4">{t(`rules.${p.body}`)}</p>
                <Link href={`/astrology/planets/${p.body.toLowerCase()}`} className="mt-4 inline-flex min-h-9 items-center gap-1 text-[10px] tracking-[0.22em] uppercase underline-offset-4 hover:text-gold hover:underline">{tpl("open")} →</Link>
              </li>
            ))}
            <li className="flex flex-col bg-[#0C0B0D] p-6 text-[#EDE6DA] col-span-full">
              <div className="grid flex-1 items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <Orbits className="opacity-90" aspect="aspect-square" interactive names={bodyNames} labels={{ open: t("sky3d.open"), close: t("sky3d.close"), hint: t("sky3d.hint"), speed: t("sky3d.speed") }} />
                {/* Under / beside the 3D sky: what the sky is doing now, so the tile is never an empty black box. */}
                <div className="space-y-4 text-sm leading-relaxed">
                  <p className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase">{t("sky3d.nowTitle")}</p>
                  {(() => {
                    const retro = sky.planets.filter((p) => p.retro).map((p) => t(`bodies.${p.body}`));
                    const venus = sky.planets.find((p) => p.body === "Venus");
                    const next = [...nextSigns].sort((a, b) => a.date.localeCompare(b.date))[0];
                    const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long" });
                    return (
                      <>
                        {venus && <p className="font-display text-xl leading-snug">{t("sky3d.venus", { sign: signs[venus.sign] })}</p>}
                        <p className="text-[#EDE6DA]/75">{retro.length ? t("sky3d.retro", { list: retro.join(", ") }) : t("sky3d.noRetro")}</p>
                        {next && <p className="text-[#EDE6DA]/75">{t("sky3d.next", { planet: t(`bodies.${next.body}`), sign: signs[next.sign], date: day(next.date) })}</p>}
                        <p className="text-[#EDE6DA]/55">{t("sky3d.how")}</p>
                      </>
                    );
                  })()}
                  <Link href="/astrology/planets" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#C6A15B]/50 px-5 text-[10px] tracking-[0.22em] uppercase hover:bg-[#C6A15B] hover:text-[#0C0B0D]">{t("sky3d.all")} →</Link>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* ——— Monthly horoscope (Admin › Venus Lab › Monthly horoscope) ——— */}
      {settings.lab.horoscope && (
        <section id="horoscope" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{th("kicker")}</p>
              <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{th("title1")} {th("title2")}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {settings.plus.tools.planets && <Link href="/astrology/planets" className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-ink">{tpl("kicker")} →</Link>}
              {settings.plus.tools.houses && <Link href="/astrology/houses" className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-ink">{tho("kicker")} →</Link>}
              {settings.plus.tools.calendar && <Link href="/astrology/calendar" className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-ink">{tbd("kicker")} →</Link>}
              {settings.plus.tools.icons && <Link href="/astrology/icons" className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-ink">{tic("kicker")} →</Link>}
              {settings.plus.tools.glossary && <Link href="/astrology/glossary" className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-ink">{tgl("kicker")} →</Link>}
              <Link href="/horoscope" className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-ink">{th("allSigns")} →</Link>
            </div>
          </div>
          <ul className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {SIGNS.map((s) => (
              <li key={s}>
                <Link href={`/horoscope/${s}`} className="flex min-h-12 items-center gap-2 rounded-full border border-hairline px-3 text-[12px] transition-colors hover:border-gold hover:text-gold">
                  <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 shrink-0 text-gold" /> <span className="min-w-0 truncate">{signs[s]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ——— Planetary hour ——— */}
      {settings.plus.tools.hour && (
        <section id="hour" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <PlanetaryHour />
        </section>
      )}

      {/* ——— The clock of the sky ——— */}
      {settings.features.astralClock !== false && (
        <section id="clock" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <AstralClock signsIn={signsIn} first={{ sun: eclipticLongitude("Sun", now), moon: eclipticLongitude("Moon", now), angle: moonPhase(now).angle }} />
        </section>
      )}

      {/* ——— Seasons wheel ——— */}
      {settings.plus.tools.seasons && (
        <section id="seasons" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <SeasonWheel />
          {settings.features.seasonOrbit !== false && <SeasonOrbit start={now.toISOString()} signs={signs} signsIn={signsIn} colours={SIGNS.map((s) => PALETTES[s][1])} />}
        </section>
      )}

      {/* ——— Moon calendar ——— */}
      <section id="moon" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{tm("kicker")}</p>
        <h2 className="mt-4 mb-10 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{tm("title")}</h2>
        {settings.features.moon3d !== false && <Moon3D className="mb-12" labels={scenes.moon as never} phases={t.raw("phases") as string[]} signs={signs} />}
        <MoonCalendar months={months} image={ui["decor.moon-window"]} signs={signs} />
      </section>

      {/* ——— Retrogrades ——— */}
      <section id="retro" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <RetroTracker stations={stations} image={ui["decor.orrery"]} signs={signs} loop={settings.features.retroLoop !== false} />
      </section>

      {/* ——— Venus, evening and morning star ——— */}
      {settings.features.venusStar !== false && (
        <section id="venus-star" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <VenusStar year={venusStarYear(now)} from={now.toISOString()} />
        </section>
      )}

      {/* ——— Eclipses ——— */}
      {settings.features.venusAtlas !== false && (
        <section id="atlas" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
          <VenusAtlas locale={locale} labels={atlas as never} />
        </section>
      )}
      <section id="eclipses" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <EclipseCalendar list={nextEclipses(8)} signs={signs} />
      </section>

      {/* ——— Coming sign changes + 3D sphere ——— */}
      <section className="mx-auto grid max-w-[1440px] items-center gap-12 hov-x pt-20 md:pt-28 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0"><IngressTimeline list={nextSigns} signs={signs} /></div>
        <div className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[2rem] p-4">
          <Armillary venusLon={venusLon} sunLon={Math.round(eclipticLongitude("Sun", now))} moonLon={Math.round(eclipticLongitude("Moon", now))} />
          <p className="mt-2 text-center text-[10px] tracking-[0.24em] text-muted uppercase">{tm("sphere")}</p>
        </div>
      </section>

      {/* ——— Element quiz ——— */}
      {f.moonTide !== false && <section id="tide" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><MoonTide /></section>}
      {f.astrolabe !== false && <section id="astrolabe" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><Astrolabe /></section>}
      {f.stainedChart !== false && <section id="glass" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><StainedChart /></section>}
      {f.skyMusic !== false && <section id="music" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><SkyMusic /></section>}
      {f.skyDice !== false && <section id="dice" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><SkyDice /></section>}
      {f.signMemory !== false && <section id="memory" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><SignMemory /></section>}
      {f.colourGame !== false && <section id="colours" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><ColourGame /></section>}
      {f.pigments !== false && <section id="pigments" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><Pigments /></section>}
      {f.paletteFan !== false && <section id="fan" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><PaletteFan /></section>}
      <section id="quiz" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <ElementQuiz cover={ui["decor.elements"]} />
      </section>

      {/* ——— Tools ——— */}
      {tools.length > 0 && (
        <section id="tools" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x py-20 md:py-28">
          <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("toolsKicker")}</p>
          <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("toolsTitle")}</h2>
          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((x, i) => {
              const src = toolImage[x.key];
              return (
                <Link key={x.key} href={x.href} className="group relative block overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]" data-cursor="view">
                  <div className="relative aspect-[4/5]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 3) * 90}ms` }}>
                    {src && <Image src={src} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" placeholder={ph(src)} className="object-cover opacity-80 transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/40 to-transparent" />
                    <span className="absolute top-5 left-5 font-mono text-[10px] tracking-[0.24em] text-[#EDE6DA]/60">0{i + 1}</span>
                    <span className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE6DA]/25 backdrop-blur transition-colors group-hover:border-[#C9A46A] group-hover:text-[#C9A46A]">
                      <Icon name={x.icon} className="h-5 w-5" />
                    </span>
                    <div className="absolute inset-x-6 bottom-6">
                      <p className="font-display text-[clamp(1.8rem,2.6vw,2.4rem)] leading-none transition-[font-style] group-hover:italic">{t(`tools.${x.key}.title`)}</p>
                      <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#EDE6DA]/70">{t(`tools.${x.key}.text`)}</p>
                      <p className="mt-5 inline-flex items-center gap-3 border-b border-[#C9A46A] pb-1 text-[11px] tracking-[0.28em] uppercase transition-[gap] group-hover:gap-5">
                        {t("open")} <Icon name="arrow" className="h-4 w-4" />
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ——— Emblem wheel ——— */}
      {settings.sections.venus && (
        <section className="relative overflow-hidden bg-[#0C0B0D] py-20 text-[#EDE6DA] md:py-28">
          <CosmicBackdrop wheel="none" tone="gold" />
          <div className="relative mx-auto max-w-[1440px] hov-x text-center">
            <p className="text-[11px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("wheelKicker")}</p>
            <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("wheelTitle")}</h2>
            <p className="mx-auto mt-5 max-w-md text-[15px] text-[#EDE6DA]/65">{t("wheelLead")}</p>
            <EmblemWheel names={signs} archetypes={archetypes} center={ARCANA[2]!.image} hint={t("wheelHint")} hintTouch={t("wheelHintTouch")} openLabel={t("wheelOpen")} />
          </div>
        </section>
      )}

      {/* ——— Personal ——— */}
      <section className="mx-auto max-w-[1200px] hov-x pt-20 text-center md:pt-28">
        <Icon name="venus" className="mx-auto h-10 w-10 text-gold" />
        <MyAstroCard />
      </section>
      <LabStrip className="py-16 md:py-24" />
      <HubTiles hub="sky" here={"/astrology"} />
    </>
  );
}

/** The Moon drawn at its phase: a lit disc with the shadow sliding across it. */
function MoonDisc({ angle }: { angle: number }) {
  // angle 0 = new, 180 = full. The terminator is an ellipse whose width follows cos(angle).
  const k = Math.cos((angle * Math.PI) / 180); // 1 new → -1 full
  const waxing = angle < 180;
  const rx = Math.abs(k) * 40;
  const litRight = waxing;
  const d = [
    "M 50 10",
    `A 40 40 0 0 ${litRight ? 1 : 0} 50 90`,
    `A ${rx} 40 0 0 ${(k > 0) === litRight ? 0 : 1} 50 10`,
    "Z",
  ].join(" ");
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-hidden>
      <defs>
        <radialGradient id="hov-moon" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFF6DE" />
          <stop offset="100%" stopColor="#D9C08B" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="40" fill="currentColor" className="text-ink/10" />
      <path d={d} fill="url(#hov-moon)" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeOpacity="0.25" className="text-gold" />
    </svg>
  );
}
