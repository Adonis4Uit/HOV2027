import { staffCards } from "@/lib/live-server";
import { pageOf } from "@/lib/staff";
import { allPairs } from "@/lib/sun-rising";
import { LESSONS } from "@/lib/venus-school";
import { allAspects } from "@/lib/aspects";
import { minorSlug, RANKS, SUITS } from "@/lib/minor";
import type { MetadataRoute } from "next";
import { SIGNS } from "@hov/astro/zodiac";
import { listArticles } from "@/lib/articles";
import { listProducts } from "@/lib/catalog";
import { READING_KINDS } from "@/lib/reading-kinds";
import { SECTION_PATHS, type SectionKey } from "@/lib/sections";
import { secretOn, SECRETS } from "@/lib/secrets";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site-url";
import { publishedIssues } from "@/lib/zine";
import { getZine } from "@/lib/zine-server";

export const revalidate = 3600;
const LOCALES = ["pl", "en", "it"] as const;

/** sitemap.xml: every public page in the three languages, with the other languages as alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, products, articles, zine, readers] = await Promise.all([getSettings(), listProducts().catch(() => []), listArticles(500).catch(() => []), getZine(), staffCards().catch(() => [])]);
  const on = (k: SectionKey) => settings.sections[k];
  const paths: { p: string; prio: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"]; mod?: string }[] = [
    { p: "", prio: 1, freq: "daily" },
    { p: "/extra", prio: 0.6, freq: "weekly" },
    ...(settings.clientNews.on ? [{ p: "/whats-new", prio: 0.4, freq: "weekly" as const }] : []),
    { p: "/today", prio: 0.6, freq: "daily" },
    { p: "/privacy", prio: 0.2, freq: "yearly" }, { p: "/terms", prio: 0.2, freq: "yearly" }, { p: "/shipping", prio: 0.2, freq: "yearly" }, { p: "/ai", prio: 0.2, freq: "yearly" },
  ];
  const shopOnly = ["/shop", "/drops", "/checkout", "/velvet"];
  for (const [k, p] of Object.entries(SECTION_PATHS) as [SectionKey, string][]) {
    if (!on(k) || !p || p.startsWith("/account")) continue;
    if (!settings.shopEnabled && shopOnly.some((x) => p === x || p.startsWith(x + "/"))) continue;
    paths.push({ p, prio: 0.8, freq: "weekly" });
  }
  paths.push({ p: "/wardrobe", prio: 0.5, freq: "monthly" }, { p: "/date-night", prio: 0.5, freq: "monthly" }, { p: "/hovapp", prio: 0.5, freq: "monthly" });
  if (settings.lab?.horoscope !== false) { paths.push({ p: "/horoscope", prio: 0.6, freq: "monthly" }); for (const s of SIGNS) paths.push({ p: `/horoscope/${s}`, prio: 0.5, freq: "monthly" }); }
  paths.push({ p: "/astrology/planets", prio: 0.5, freq: "weekly" }, ...["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"].map((x) => ({ p: `/astrology/planets/${x}`, prio: 0.5, freq: "weekly" as const })));
  if (settings.podcast?.on) paths.push({ p: "/podcast", prio: 0.5, freq: "weekly" });
  if (settings.features.pressPage !== false) paths.push({ p: "/press", prio: 0.4, freq: "monthly" });
  if (on("astrology") && settings.features.aspectPages !== false) paths.push({ p: "/astrology/aspects", prio: 0.6, freq: "weekly" }, ...allAspects().map((x) => ({ p: `/astrology/aspects/${x}`, prio: 0.4, freq: "monthly" as const })));
  if (on("readings") && settings.features.liveReading !== false) paths.push({ p: "/live", prio: 0.5, freq: "monthly" });
  if (on("astrology")) {
    const f = settings.features;
    for (const [k, p] of [["marsAnger", "mars"], ["mercuryWrites", "mercury"]] as const) if (f[k] !== false) paths.push(...SIGNS.map((s) => ({ p: `/astrology/${p}/${s}`, prio: 0.6, freq: "monthly" as const })));
    if (f.moonSign !== false) paths.push({ p: "/astrology/moon", prio: 0.7, freq: "monthly" }, ...SIGNS.map((s) => ({ p: `/astrology/moon/${s}`, prio: 0.6, freq: "monthly" as const })));
    for (const [k, p] of [["planetReturns", "returns"], ["tonightSky", "tonight"], ["jupiterYear", "jupiter"], ["birthChart", "chart"], ["chartCouture", "chart/couture"], ["worldMap", "world"], ["moonReturn", "moon-return"], ["yearHouse", "year-house"], ["homeAway", "home-away"], ["generations", "generations"], ["eveningPage", "evening"], ["skyMonth", "month"], ["retroPages", "retrograde"], ["peopleMoons", "moons"], ["sunDegree", "degree"], ["hourFinder", "hour"], ["chartRuler", "ruler"], ["planetHours", "hours"], ["emptyHouses", "empty-houses"], ["siderealVenus", "sidereal"], ["lilithChiron", "lilith"], ["chineseVenus", "chinese"], ["petChart", "pet"], ["starMap", "star-map"], ["birthFlower", "flower"]] as const) if (f[k] !== false) paths.push({ p: `/astrology/${p}`, prio: 0.6, freq: "monthly" });
  }
  paths.push({ p: "/astrology/calendar", prio: 0.5, freq: "weekly" });
  paths.push({ p: "/astrology/icons", prio: 0.4, freq: "monthly" });
  paths.push({ p: "/astrology/glossary", prio: 0.4, freq: "monthly" }, { p: "/astrology/together", prio: 0.6, freq: "monthly" });
  paths.push({ p: "/astrology/houses", prio: 0.5, freq: "monthly" }, ...Array.from({ length: 12 }, (_, i) => ({ p: `/astrology/houses/${i + 1}`, prio: 0.4, freq: "monthly" as const })));
  if (on("tarot")) for (let n = 1; n <= 22; n++) paths.push({ p: `/tarot/${n}`, prio: 0.5, freq: "monthly" });
  if (on("tarot")) for (const s of SUITS) for (const r of RANKS) paths.push({ p: `/tarot/${minorSlug(s, r)}`, prio: 0.4, freq: "monthly" });
  if (on("venus")) paths.push({ p: "/venus/style", prio: 0.8, freq: "monthly" }, { p: "/venus/famous", prio: 0.7, freq: "monthly" }, { p: "/venus/two-minutes", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusLooks !== false) paths.push({ p: "/venus/looks", prio: 0.7, freq: "monthly" }, ...SIGNS.map((s) => ({ p: `/venus/${s}/looks`, prio: 0.6, freq: "monthly" as const })));
  if (on("venus") && settings.features.lookMachine !== false) paths.push({ p: "/venus/machine", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusLookbook !== false) paths.push({ p: "/venus/lookbook", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusBeauty !== false) paths.push({ p: "/venus/beauty", prio: 0.7, freq: "monthly" }, ...SIGNS.map((s) => ({ p: `/venus/${s}/beauty`, prio: 0.6, freq: "monthly" as const })));
  if (settings.features.stainAid !== false) paths.push({ p: "/care/stains", prio: 0.7, freq: "monthly" });
  if (on("journal")) for (const [k, p] of [["vintageNear", "vintage"], ["readingPaths", "paths"], ["wordWhy", "words"], ["houseStories", "houses"], ["mostSaved", "loved"], ["askEditors", "ask"], ["labelBook", "labels"], ["readerLetters", "letters"]] as const) if (settings.features[k] !== false) paths.push({ p: `/journal/${p}`, prio: 0.7, freq: "monthly" });
  if (on("community") && settings.features.weekQuestion !== false) paths.push({ p: "/salon/question", prio: 0.6, freq: "weekly" });
  if (on("community") && settings.features.bookClub !== false) paths.push({ p: "/salon/books", prio: 0.6, freq: "monthly" });
  if (on("tarot")) for (const [k, p] of [["seasonSpread", "season"], ["cameTrue", "after"]] as const) if (settings.features[k] !== false) paths.push({ p: `/tarot/${p}`, prio: 0.6, freq: "monthly" });
  if (on("numerology") && settings.features.numberDiary !== false) paths.push({ p: "/numerology/diary", prio: 0.6, freq: "monthly" });
  if (on("numerology") && settings.features.numbersCourse !== false) paths.push({ p: "/numerology/course", prio: 0.7, freq: "monthly" });
  if (on("venus")) for (const [k, p] of [["venusChapter", "chapter"], ["venusGoddesses", "goddesses"], ["seasonChange", "season"]] as const) if (settings.features[k] !== false) paths.push({ p: `/venus/${p}`, prio: 0.7, freq: "monthly" });
  if (on("astrology") && settings.features.sunRising !== false) paths.push({ p: "/astrology/sun-rising", prio: 0.7, freq: "monthly" });
  if (on("astrology") && settings.features.sunRising !== false) paths.push(...allPairs().map((x) => ({ p: `/astrology/sun-rising/${x}`, prio: 0.6, freq: "monthly" as const })));
  if (on("numerology") && settings.features.numbersCouture !== false) paths.push({ p: "/numerology/couture", prio: 0.8, freq: "monthly" });
  if (on("matrix") && settings.features.matrixCouture !== false) paths.push({ p: "/matrix/couture", prio: 0.8, freq: "monthly" });
  if (on("astrology") && settings.features.retroPages !== false) for (const x of ["mercury", "venus", "mars"]) paths.push({ p: `/astrology/retrograde/${x}`, prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.pairPages !== false) for (let i = 1; i < 22; i++) for (let j = i + 1; j <= 22; j++) paths.push({ p: `/tarot/pairs/${i}-${j}`, prio: 0.4, freq: "yearly" });
  if (on("astrology") && settings.features.sunDegree !== false) for (let i = 1; i <= 360; i++) paths.push({ p: `/astrology/degree/${i}`, prio: 0.3, freq: "yearly" });
  if (on("matrix") && settings.features.matrixFive !== false) paths.push({ p: "/matrix/five", prio: 0.7, freq: "monthly" });
  if (settings.features.styleConsult !== false) paths.push({ p: "/consultations", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.matrixPack !== false) paths.push({ p: "/matrix/complete", prio: 0.8, freq: "monthly" });
  if (on("matrix") && settings.features.matrixPrograms !== false) paths.push({ p: "/matrix/programs", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.yearCode !== false) paths.push({ p: "/matrix/year-code", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.arcStyle !== false) paths.push({ p: "/matrix/style", prio: 0.8, freq: "monthly" }, ...Array.from({ length: 22 }, (_, i) => ({ p: `/matrix/style/${i + 1}`, prio: 0.6, freq: "monthly" as const })));
  if (on("tarot") && settings.features.deckMatch !== false) paths.push({ p: "/tarot/match", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.deskCard !== false) paths.push({ p: "/tarot/desk-card", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.weekSpread !== false) paths.push({ p: "/tarot/week", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.threeAges !== false) paths.push({ p: "/tarot/ages", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.pairPages !== false) paths.push({ p: "/tarot/pairs", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.arcLetter !== false) paths.push({ p: "/matrix/letter", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.matrixAloud !== false) paths.push({ p: "/matrix/aloud", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.nineRibbon !== false) paths.push({ p: "/numerology/nine", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.deckPage !== false) paths.push({ p: "/tarot/decks", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.cardPhotos !== false) paths.push({ p: "/tarot/memories", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.plainPortrait !== false) paths.push({ p: "/matrix/plain", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.arcPeople !== false) paths.push({ p: "/matrix/people", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.birthHour !== false) paths.push({ p: "/numerology/hour", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.missingWear !== false) paths.push({ p: "/numerology/missing", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.yearAgenda !== false) paths.push({ p: "/numerology/agenda", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberTwo !== false) paths.push({ p: "/numerology/two", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberPast !== false) paths.push({ p: "/numerology/past", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberWeek !== false) paths.push({ p: "/numerology/week", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.matrixWear !== false) paths.push({ p: "/matrix/wear", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.matrixProject !== false) paths.push({ p: "/matrix/project", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.threeTongues !== false) paths.push({ p: "/matrix/three", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberDreams !== false) paths.push({ p: "/numerology/dreams", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberFamily !== false) paths.push({ p: "/numerology/family", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberBaby !== false) paths.push({ p: "/numerology/baby", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.numberChart !== false) paths.push({ p: "/numerology/chart", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.matrixDays !== false) paths.push({ p: "/matrix/days", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.matrixDeep !== false) paths.push({ p: "/matrix/deep", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.dayWhen !== false) paths.push({ p: "/numerology/day-when", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.tripMode !== false) paths.push({ p: "/venus/travel", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.answerDeck !== false) paths.push({ p: "/tarot/answers", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.imageSpread !== false) paths.push({ p: "/tarot/images", prio: 0.7, freq: "monthly" });
  if (on("matrix") && settings.features.familyMatrix !== false) paths.push({ p: "/matrix/family", prio: 0.7, freq: "monthly" });
  if (on("numerology") && settings.features.homeNumber !== false) paths.push({ p: "/numerology/home", prio: 0.7, freq: "monthly" });
  if (settings.shopEnabled && settings.features.cardVoucher !== false) paths.push({ p: "/gifts/voucher", prio: 0.6, freq: "monthly" });
  if (settings.features.manifestoPage !== false) paths.push({ p: "/about/manifesto", prio: 0.7, freq: "yearly" });
  if (on("tarot")) for (const [k, p] of [["tarotCouture", "couture"], ["tarotLibrary", "library"]] as const) if (settings.features[k] !== false) paths.push({ p: `/tarot/${p}`, prio: 0.8, freq: "weekly" });
  if (on("tarot") && settings.features.courtPeople !== false) paths.push({ p: "/tarot/court", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.cardNotebook !== false) paths.push({ p: "/tarot/notebook", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.foolRoad !== false) paths.push({ p: "/tarot/fool", prio: 0.7, freq: "monthly" });
  if (settings.features.myBook !== false) paths.push({ p: "/my-book", prio: 0.7, freq: "monthly" });
  if (settings.features.giftPage !== false) paths.push({ p: "/for-you", prio: 0.7, freq: "monthly" });
  if (settings.features.startHere !== false) paths.push({ p: "/start", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.youCards !== false) paths.push({ p: "/tarot/you", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.yearCards !== false) paths.push({ p: "/tarot/year", prio: 0.7, freq: "monthly" });
  if (on("tarot") && settings.features.buyOrNot !== false) paths.push({ p: "/tarot/buy", prio: 0.7, freq: "monthly" });
  if (on("astrology") && settings.features.skyOneLine !== false) paths.push({ p: "/astrology/one-line", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.signFeast !== false) paths.push({ p: "/venus/feast", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusMars !== false) paths.push({ p: "/venus/mars", prio: 0.7, freq: "monthly" });
  if (on("astrology") && settings.features.lifeLine !== false) paths.push({ p: "/astrology/life-line", prio: 0.7, freq: "monthly" });
  if (on("astrology") && settings.features.mercuryWrites !== false) paths.push({ p: "/astrology/mercury", prio: 0.7, freq: "monthly" });
  if (on("astrology") && settings.features.marsAnger !== false) paths.push({ p: "/astrology/mars", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusUniform !== false) paths.push({ p: "/venus/uniform", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.hardDays !== false) paths.push({ p: "/venus/occasions", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusBedroom !== false) paths.push({ p: "/venus/bedroom", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.dressFor !== false) paths.push({ p: "/venus/dress-for", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.faceLines !== false) paths.push({ p: "/venus/necklines", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.fivePieces !== false) paths.push({ p: "/venus/five-pieces", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.mendVenus !== false) paths.push({ p: "/venus/mending", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusTouch !== false) paths.push({ p: "/venus/fabrics", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusPairings !== false) paths.push({ p: "/venus/pairings", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusWork !== false) paths.push({ p: "/venus/work", prio: 0.7, freq: "monthly" });
  if (on("venus")) { const open = SECRETS.filter((k) => secretOn(k, settings.features)); if (open.length) paths.push({ p: "/venus/secrets", prio: 0.7, freq: "monthly" }); for (const k of open) paths.push({ p: `/venus/secrets/${k}`, prio: 0.7, freq: k === "weather" ? "daily" : "monthly" }); }
  if (on("venus") && settings.features.venusMother !== false) paths.push({ p: "/venus/mother", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusCabin !== false) paths.push({ p: "/venus/cabin", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusGuest !== false) paths.push({ p: "/venus/guest", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.styleBook !== false) paths.push({ p: "/venus/styles", prio: 0.7, freq: "monthly" });
  if (on("venus") && settings.features.venusSchool !== false) paths.push({ p: "/venus/school", prio: 0.7, freq: "monthly" }, ...LESSONS.map((x) => ({ p: `/venus/school/${x}`, prio: 0.6, freq: "monthly" as const })));
  if (settings.features.portrait !== false) paths.push({ p: "/portrait", prio: 0.8, freq: "monthly" }, ...["rising", "midheaven"].flatMap((x) => SIGNS.map((s) => ({ p: `/portrait/${x}/${s}`, prio: 0.6, freq: "monthly" as const }))));
  if (on("venus")) for (const s of SIGNS) paths.push({ p: `/venus/${s}`, prio: 0.7, freq: "monthly" });
  if (on("readings")) for (const k of READING_KINDS) paths.push({ p: `/readings/${k}`, prio: 0.6, freq: "monthly" });
  if (settings.shopEnabled) {
    paths.push({ p: "/shop", prio: 0.9, freq: "daily" }, { p: "/shop/colours", prio: 0.4, freq: "monthly" }, ...(settings.features.pieceMonth !== false && settings.pieceMonth.now ? [{ p: "/shop/month", prio: 0.6, freq: "monthly" as const }] : []));
    for (const pr of products) paths.push({ p: `/shop/${pr.slug}`, prio: 0.7, freq: "weekly" });
  }
  if (on("journal")) for (const a of articles) paths.push({ p: `/journal/${a.slug}`, prio: 0.6, freq: "monthly", mod: a.published_at ?? undefined });
  if (on("tarot")) for (const c of readers) { const p = pageOf(c); if (p) paths.push({ p, prio: 0.6, freq: "monthly" }); }
  if (on("zine") && zine.enabled) for (const i of publishedIssues(zine)) paths.push({ p: `/zine/${i.slug}`, prio: 0.6, freq: "monthly", mod: i.date });
  const seen = new Set<string>();
  return paths.filter((x) => (seen.has(x.p) ? false : (seen.add(x.p), true))).flatMap((x) =>
    LOCALES.map((l) => ({
      url: `${SITE_URL}/${l}${x.p}`,
      lastModified: x.mod ? new Date(x.mod) : undefined,
      changeFrequency: x.freq,
      priority: x.prio,
      alternates: { languages: Object.fromEntries(LOCALES.map((o) => [o, `${SITE_URL}/${o}${x.p}`])) },
    })),
  );
}
