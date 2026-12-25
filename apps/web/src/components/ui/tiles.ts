import { secretOn, SECRETS } from "@/lib/secrets";
import { ARCANA } from "@/lib/tarot";
import { TILE_KEYS, type TileKey } from "@/lib/page-look";
import type { SectionKey } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { getZine } from "@/lib/zine-server";
import type { getSiteImages } from "@/lib/site-media";

export const imgSrc = (x: unknown): string => (typeof x === "string" ? x : (x as { src?: string })?.src ?? "");

/** The picture of every tile, taken from the site images (Admin › Images and video), so the owner can change them. */
export function tilePictures(im: Awaited<ReturnType<typeof getSiteImages>>, sign = "libra"): Record<TileKey, string> {
  const P = im.pages as Record<string, string>;
  const pl = im.planets as Record<string, string>;
  const of = (r: unknown, k: string) => imgSrc((r as Record<string, unknown>)[k]);
  return {
    shop: P.shop!, drops: P.drops!, sold: imgSrc(im.atelier.archive), compare: of(im.looks, "gemini"), colours: of(im.looks, "taurus"), auctions: of(im.drops, "leo"), looks: of(im.looks, "leo"), gifts: P.gifts!, care: imgSrc(im.atelier.repair), tradein: imgSrc(im.atelier.packaging), velvet: of(im.portraits, "scorpio"), hunt: of(im.stills, "gemini"),
    passport: P.calculator!, signs: of(im.emblems, sign), quiz: of(im.portraits, "pisces"), wardrobe: of(im.stills, sign), fitting: imgSrc(im.atelier.fitting), scanner: P.scanner!, birthday: of(im.drops, sign), icons: of(im.portraits, "leo"), dateNight: of(im.looks, "scorpio"), together: of(im.portraits, "libra"),
    astrology: P.astrology!, today: pl.moon!, horoscope: pl.sun!, planets: pl.venus!, houses: pl.earth!, calendar: pl.saturn!, glossary: pl.mercury!, tonight: of(im.portraits, "aquarius"), jupiter: pl.jupiter!, birthChart: pl.venus!, chartCouture: of(im.looks, "pisces"), ruler: pl.sun!, hours: pl.venus!, emptyHouses: of(im.portraits, "cancer"), sidereal: of(im.portraits, "pisces"), transitDiary: of(im.portraits, "gemini"), venusChapter: pl.venus!, goddesses: of(im.portraits, "libra"), seasonChange: of(im.portraits, "virgo"), sunRising: of(im.portraits, "sagittarius"), numbersCouture: of(im.looks, "libra"), matrixCouture: of(im.looks, "aquarius"), matrixFive: of(im.looks, "scorpio"), dayWhen: of(im.looks, "cancer"), answerDeck: of(im.looks, "scorpio"), imageSpread: of(im.looks, "libra"), familyMatrix: of(im.looks, "leo"), homeNumber: of(im.looks, "taurus"), court: of(im.portraits, "leo"), yearCards: of(im.looks, "capricorn"), buyOrNot: of(im.looks, "taurus"), oneLine: of(im.portraits, "gemini"), feast: of(im.looks, "leo"), venusMars: of(im.portraits, "scorpio"), lifeLine: of(im.portraits, "capricorn"), myMercury: of(im.looks, "gemini"), myMars: of(im.looks, "aries"), uniform: of(im.looks, "capricorn"), work: of(im.looks, "virgo"), secrets: of(im.stills, "scorpio"), mother: of(im.portraits, "cancer"), cabin: of(im.stills, "sagittarius"), guest: of(im.stills, "taurus"), styles: of(im.looks, "aquarius"), season: imgSrc(ARCANA[17]!.image), after: imgSrc(ARCANA[9]!.image), numberDiary: imgSrc(ARCANA[21]!.image), moonSign: of(im.oracle, "cancer"), returns: of(im.portraits, "capricorn"), lilith: of(im.portraits, "scorpio"), chinese: of(im.portraits, "sagittarius"), pet: of(im.portraits, "taurus"), starMap: of(im.portraits, "aquarius"), flower: of(im.portraits, "virgo"),
    numerology: P.numerology!, matrix: P.matrix!, tarotCouture: imgSrc(ARCANA[2]!.image), tarotLibrary: imgSrc(ARCANA[1]!.image), energies: imgSrc(ARCANA[5]!.image), tarot: P.tarot!, numbers: imgSrc(ARCANA[9]!.image), calculators: imgSrc(ARCANA[1]!.image), reports: P.readings!, readings: of(im.oracle, sign),
    stains: imgSrc(im.atelier.repair), vintageNear: imgSrc(im.atelier.archive), paths: of(im.oracle, "sagittarius"), fashionWords: imgSrc(im.atelier.archive), fashionHouses: imgSrc(im.atelier.fitting), readerLetters: imgSrc(im.atelier.packaging), weekQuestion: of(im.oracle, "gemini"),
    journal: P.journal!, zine: P.newsletter!, podcast: of(im.portraits, "gemini"), salon: P.warsaw!, members: of(im.portraits, "libra"), social: P.social!, atelier: imgSrc(im.atelier.fitting), about: P.mirror!, help: P.account!, shipping: imgSrc(im.atelier.packaging), documents: P.checkout!, extra: of(im.oracle, "aquarius"), news: of(im.stills, "aquarius"), account: P.account!,
  };
}

/** Is the page of a tile open to visitors? The same switches the pages themselves look at, so no tile leads to a 404. */
export async function openTiles(): Promise<(k: TileKey) => boolean> {
  const [s, zine] = await Promise.all([getSettings(), getZine()]);
  const sec = (k: SectionKey) => s.sections[k] !== false;
  const f = s.features as Record<string, boolean>;
  const lab = s.lab as unknown as Record<string, boolean>;
  const plus = s.plus.tools;
  const shop = s.shopEnabled;
  const off: Partial<Record<TileKey, boolean>> = {
    shop: !shop, drops: !shop || !sec("drops"), sold: !shop, compare: !shop || !plus.compare, colours: !plus.colours, auctions: !shop || !f.auction, looks: !f.lookOfWeek && !f.challenges, gifts: !sec("gifts") || (!shop && !sec("readings")), care: !f.careGuide, tradein: !lab.tradein, velvet: !shop, hunt: !lab.hunt,
    passport: !sec("calculator"), signs: !sec("venus"), quiz: !f.quiz, wardrobe: !["wheel", "tension", "decans", "scent", "palette", "sound", "light", "story", "birthday"].some((k) => lab[k]), fitting: !sec("fitting"), scanner: !sec("scanner"), birthday: !f.birthdaySurprise, icons: !plus.icons, dateNight: !lab.datenight, together: !sec("astrology") || f.together === false,
    astrology: !sec("astrology"), today: !lab.today, horoscope: !lab.horoscope, planets: !plus.planets, houses: !plus.houses, calendar: !plus.calendar, glossary: !plus.glossary,
    tonight: !sec("astrology") || f.tonightSky === false, jupiter: !sec("astrology") || f.jupiterYear === false, birthChart: !sec("astrology") || f.birthChart === false, chartCouture: !sec("astrology") || f.chartCouture === false, ruler: !sec("astrology") || f.chartRuler === false, hours: !sec("astrology") || f.planetHours === false, emptyHouses: !sec("astrology") || f.emptyHouses === false, sidereal: !sec("astrology") || f.siderealVenus === false, transitDiary: !sec("astrology") || f.transitDiary === false, venusChapter: !sec("venus") || f.venusChapter === false, goddesses: !sec("venus") || f.venusGoddesses === false, seasonChange: !sec("venus") || f.seasonChange === false, sunRising: !sec("astrology") || f.sunRising === false, numbersCouture: !sec("numerology") || f.numbersCouture === false, matrixCouture: !sec("matrix") || f.matrixCouture === false, matrixFive: !sec("matrix") || f.matrixFive === false, dayWhen: !sec("numerology") || f.dayWhen === false, answerDeck: !sec("tarot") || f.answerDeck === false, imageSpread: !sec("tarot") || f.imageSpread === false, familyMatrix: !sec("matrix") || f.familyMatrix === false, homeNumber: !sec("numerology") || f.homeNumber === false, court: !sec("tarot") || f.courtPeople === false, yearCards: !sec("tarot") || f.yearCards === false, buyOrNot: !sec("tarot") || f.buyOrNot === false, oneLine: !sec("astrology") || f.skyOneLine === false, feast: !sec("venus") || f.signFeast === false, venusMars: !sec("venus") || f.venusMars === false, lifeLine: !sec("astrology") || f.lifeLine === false, myMercury: !sec("astrology") || f.mercuryWrites === false, myMars: !sec("astrology") || f.marsAnger === false, uniform: !sec("venus") || f.venusUniform === false, work: !sec("venus") || f.venusWork === false, secrets: !sec("venus") || !SECRETS.some((k) => secretOn(k, f)), mother: !sec("venus") || f.venusMother === false, cabin: !sec("venus") || f.venusCabin === false, guest: !sec("venus") || f.venusGuest === false, styles: !sec("venus") || f.styleBook === false,
    tarotCouture: !sec("tarot") || f.tarotCouture === false, tarotLibrary: !sec("tarot") || f.tarotLibrary === false,
    season: !sec("tarot") || f.seasonSpread === false, after: !sec("tarot") || f.cameTrue === false, numberDiary: !sec("numerology") || f.numberDiary === false,
    moonSign: !sec("astrology") || f.moonSign === false, returns: !sec("astrology") || f.planetReturns === false, lilith: !sec("astrology") || f.lilithChiron === false, chinese: !sec("astrology") || f.chineseVenus === false, pet: !sec("astrology") || f.petChart === false, starMap: !sec("astrology") || f.starMap === false, flower: !sec("astrology") || f.birthFlower === false,
    numerology: !sec("numerology"), matrix: !sec("matrix"), energies: !sec("energies"), tarot: !sec("tarot"), numbers: !sec("numbers"), calculators: !sec("calculators"), reports: !sec("reports"), readings: !sec("readings"),
    stains: f.stainAid === false, vintageNear: !sec("journal") || f.vintageNear === false, paths: !sec("journal") || f.readingPaths === false, fashionWords: !sec("journal") || f.wordWhy === false, fashionHouses: !sec("journal") || f.houseStories === false, readerLetters: !sec("journal") || f.readerLetters === false, weekQuestion: !sec("community") || f.weekQuestion === false,
    journal: !sec("journal"), zine: !sec("zine") || !zine.enabled, podcast: !s.podcast.on, salon: !sec("community"), members: !sec("community"), social: !sec("social"), atelier: !sec("atelier"), about: !sec("about"), help: !sec("help"), news: !s.clientNews.on,
  };
  return (k) => TILE_KEYS.includes(k) && !off[k];
}
