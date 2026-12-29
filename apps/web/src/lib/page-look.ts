/**
 * The common look of the inner pages (Admin › Sections › «Inner pages», site_settings «page_look»):
 * the side margin on phones, the size of the titles and «Go on from here» (the linked pages at the bottom).
 */
export type PageMargin = "narrow" | "normal" | "wide";
export type TitleSize = "small" | "normal" | "large";
export type NextLook = "pictures" | "simple";

/** Every page that can be suggested at the bottom of another one: address of each tile (names in the messages, Hub.t). */
export const TILE_HREF = {
  shop: "/shop", drops: "/drops", pieceMonth: "/shop/month", sold: "/shop/sold", compare: "/shop/compare", colours: "/shop/colours", auctions: "/auctions", looks: "/looks", gifts: "/gifts", care: "/care", tradein: "/trade-in", velvet: "/velvet", hunt: "/hunt",
  passport: "/calculator", signs: "/venus", quiz: "/venus-quiz", wardrobe: "/wardrobe", fitting: "/fitting", scanner: "/scanner", birthday: "/birthday", icons: "/astrology/icons", dateNight: "/date-night", together: "/astrology/together",
  astrology: "/astrology", today: "/today", horoscope: "/horoscope", planets: "/astrology/planets", houses: "/astrology/houses", calendar: "/astrology/calendar", glossary: "/astrology/glossary",
  tarotCouture: "/tarot/couture", numbersCouture: "/numerology/couture", matrixCouture: "/matrix/couture", tarotLibrary: "/tarot/library", season: "/tarot/season", after: "/tarot/after", live: "/tarot/live", numberDiary: "/numerology/diary",
  moonSign: "/astrology/moon", returns: "/astrology/returns", lilith: "/astrology/lilith", chinese: "/astrology/chinese", pet: "/astrology/pet", starMap: "/astrology/star-map", flower: "/astrology/flower",
  tonight: "/astrology/tonight", jupiter: "/astrology/jupiter", birthChart: "/astrology/chart", chartCouture: "/astrology/chart/couture", worldMap: "/astrology/world", moonReturn: "/astrology/moon-return", yearHouse: "/astrology/year-house", homeAway: "/astrology/home-away", generations: "/astrology/generations", eveningPage: "/astrology/evening", skyMonth: "/astrology/month", retroPages: "/astrology/retrograde", peopleMoons: "/astrology/moons", sunDegree: "/astrology/degree", hourFinder: "/astrology/hour", ruler: "/astrology/ruler", hours: "/astrology/hours", emptyHouses: "/astrology/empty-houses", sidereal: "/astrology/sidereal", transitDiary: "/astrology/diary", venusChapter: "/venus/chapter", goddesses: "/venus/goddesses", seasonChange: "/venus/season", sunRising: "/astrology/sun-rising", matrixFive: "/matrix/five", styleConsult: "/consultations", matrixPrograms: "/matrix/programs", yearCode: "/matrix/year-code", arcStyle: "/matrix/style", deckMatch: "/tarot/match", deskCard: "/tarot/desk-card", weekSpread: "/tarot/week", threeAges: "/tarot/ages", pairPages: "/tarot/pairs", arcLetter: "/matrix/letter", matrixAloud: "/matrix/aloud", nineRibbon: "/numerology/nine", deckPage: "/tarot/decks", cardPhotos: "/tarot/memories", plainPortrait: "/matrix/plain", arcPeople: "/matrix/people", birthHour: "/numerology/hour", missingWear: "/numerology/missing", yearAgenda: "/numerology/agenda", numberTwo: "/numerology/two", numberPast: "/numerology/past", numberWeek: "/numerology/week", matrixWear: "/matrix/wear", matrixProject: "/matrix/project", threeTongues: "/matrix/three", numberDreams: "/numerology/dreams", numberFamily: "/numerology/family", numberBaby: "/numerology/baby", numberChart: "/numerology/chart", matrixDays: "/matrix/days", matrixDeep: "/matrix/deep", dayWhen: "/numerology/day-when", tripMode: "/venus/travel", answerDeck: "/tarot/answers", imageSpread: "/tarot/images", familyMatrix: "/matrix/family", homeNumber: "/numerology/home", court: "/tarot/court", notebook: "/tarot/notebook", foolRoad: "/tarot/fool", myBook: "/my-book", giftPage: "/for-you", startHere: "/start", youCards: "/tarot/you", yearCards: "/tarot/year", buyOrNot: "/tarot/buy", oneLine: "/astrology/one-line", feast: "/venus/feast", venusMars: "/venus/mars", lifeLine: "/astrology/life-line", myMercury: "/astrology/mercury", myMars: "/astrology/mars", pairings: "/venus/pairings", fabricTouch: "/venus/fabrics", mending: "/venus/mending", fivePieces: "/venus/five-pieces", faceLines: "/venus/necklines", dressFor: "/venus/dress-for", venusBedroom: "/venus/bedroom", hardDays: "/venus/occasions", uniform: "/venus/uniform", work: "/venus/work", secrets: "/venus/secrets", mother: "/venus/mother", cabin: "/venus/cabin", guest: "/venus/guest", styles: "/venus/styles",
  numerology: "/numerology", matrix: "/matrix", energies: "/matrix/energy", tarot: "/tarot", numbers: "/numbers", calculators: "/calculators", reports: "/reports", readings: "/readings",
  stains: "/care/stains", vintageNear: "/journal/vintage", paths: "/journal/paths", fashionWords: "/journal/words", fashionHouses: "/journal/houses", mostSaved: "/journal/loved", bookClub: "/salon/books", askEditors: "/journal/ask", labelBook: "/journal/labels", readerLetters: "/journal/letters", weekQuestion: "/salon/question",
  journal: "/journal", zine: "/zine", podcast: "/podcast", salon: "/salon", members: "/salon/members", social: "/social", atelier: "/atelier", about: "/about", help: "/help", shipping: "/shipping", documents: "/documents", extra: "/extra", news: "/whats-new", account: "/account",
} as const;
export type TileKey = keyof typeof TILE_HREF;
export const TILE_KEYS = Object.keys(TILE_HREF) as TileKey[];
const isTile = (k: unknown): k is TileKey => typeof k === "string" && k in TILE_HREF;

/** The inner pages with «Go on from here» and what each one suggests. The detail pages follow their list (e.g. every auction → «auctions»). */
export const NEXT_DEFAULT = {
  shop: ["looks", "colours", "gifts", "care"],
  pieceMonth: ["shop", "care", "looks", "journal"],
  sold: ["shop", "drops", "gifts", "tradein"],
  compare: ["shop", "care", "colours", "gifts"],
  colours: ["scanner", "shop", "passport", "wardrobe"],
  drops: ["shop", "signs", "auctions", "journal"],
  looks: ["salon", "shop", "colours", "quiz"],
  auctions: ["shop", "drops", "sold", "care"],
  gifts: ["shop", "passport", "reports", "birthday"],
  care: ["stains", "atelier", "tradein", "vintageNear"],
  tradein: ["shop", "care", "atelier", "help"],
  atelier: ["care", "shop", "about", "journal"],
  velvet: ["auctions", "drops", "shop", "account"],
  hunt: ["shop", "drops", "quiz", "salon"],
  passport: ["signs", "matrix", "horoscope", "reports"],
  quiz: ["passport", "signs", "wardrobe", "reports"],
  wardrobe: ["signs", "colours", "shop", "fitting"],
  fitting: ["wardrobe", "colours", "scanner", "shop"],
  scanner: ["colours", "wardrobe", "passport", "shop"],
  birthday: ["flower", "returns", "starMap", "gifts"],
  dateNight: ["passport", "signs", "wardrobe", "quiz"],
  together: ["dateNight", "passport", "matrix", "reports"],
  icons: ["signs", "journal", "wardrobe", "quiz"],
  calendar: ["today", "horoscope", "returns", "starMap"],
  glossary: ["planets", "houses", "astrology", "passport"],
  houses: ["planets", "glossary", "passport", "reports"],
  horoscope: ["today", "moonSign", "calendar", "reports"],
  tarot: ["live", "season", "after", "readings"],
  energies: ["matrix", "tarot", "numerology", "reports"],
  numbers: ["numerology", "matrix", "energies", "calculators"],
  calculators: ["passport", "matrix", "numerology", "reports"],
  readings: ["reports", "passport", "tarot", "matrix"],
  reports: ["readings", "passport", "matrix", "horoscope"],
  journal: ["fashionWords", "fashionHouses", "readerLetters", "paths", "mostSaved", "labelBook", "askEditors"],
  zine: ["journal", "icons", "social", "salon"],
  podcast: ["journal", "zine", "horoscope", "tarot"],
  salon: ["weekQuestion", "bookClub", "looks", "journal", "passport"],
  social: ["salon", "journal", "zine", "looks"],
  about: ["shop", "atelier", "journal", "help"],
  help: ["shipping", "documents", "salon", "about"],
  documents: ["help", "shipping", "about", "shop"],
  news: ["extra", "shop", "journal", "passport"],
} satisfies Record<string, TileKey[]>;
export type NextPage = keyof typeof NEXT_DEFAULT;
export const NEXT_PAGE_KEYS = Object.keys(NEXT_DEFAULT) as NextPage[];
/** When a suggested page is switched off, its place goes to the first of these that is on. */
export const NEXT_SPARE: TileKey[] = ["passport", "journal", "horoscope", "shop", "tarot", "about"];

export type PageLook = { margin: PageMargin; title: TitleSize; next: { on: boolean; look: NextLook; count: 3 | 4; links: Partial<Record<NextPage, TileKey[]>> } };
export const PAGE_LOOK_DEFAULT: PageLook = { margin: "normal", title: "normal", next: { on: true, look: "pictures", count: 4, links: {} } };

export function normalizePageLook(v: unknown): PageLook {
  const o = (v && typeof v === "object" ? v : {}) as Partial<PageLook>;
  const n = (o.next && typeof o.next === "object" ? o.next : {}) as Partial<PageLook["next"]>;
  const links: PageLook["next"]["links"] = {};
  for (const k of NEXT_PAGE_KEYS) {
    const l = (n.links as Record<string, unknown> | undefined)?.[k];
    if (Array.isArray(l)) links[k] = [...new Set(l.filter(isTile))].slice(0, 4);
  }
  return {
    margin: o.margin === "narrow" || o.margin === "wide" ? o.margin : "normal",
    title: o.title === "small" || o.title === "large" ? o.title : "normal",
    next: { on: n.on !== false, look: n.look === "simple" ? "simple" : "pictures", count: n.count === 3 ? 3 : 4, links },
  };
}

export const MARGIN_PX: Record<PageMargin, number> = { narrow: 16, normal: 20, wide: 24 };
const TITLE: Record<TitleSize, string> = { small: "clamp(2rem,4.6vw,3.3rem)", normal: "clamp(2.3rem,5.6vw,4.1rem)", large: "clamp(2.6rem,6.6vw,4.9rem)" };
/** The two measures as CSS variables, written once in the site's layout. */
export const pageLookCss = (p: PageLook) => `:root{--hov-x:${MARGIN_PX[p.margin]}px;--hov-h1:${TITLE[p.title]}}@media(min-width:640px){:root{--hov-x:24px}}`;
