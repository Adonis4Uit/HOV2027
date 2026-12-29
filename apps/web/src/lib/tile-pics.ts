/**
 * N98 (28/12/2026): every tool has its own picture (group «Tiles» of Admin › Images). Before, a dozen pictures were shared by 150 cards.
 * The files are /gen/tiles/<key>.jpg (4:5). No imports: this list is read in the browser too.
 */
export const TILE_PIC_KEYS = [
  "tarot", "couture", "minor", "numcouture", "matcouture", "numcourse", "mytarot", "mymatrix", "after", "live", "court", "notebook", "new", "fool", "you", "decks", "memories", "mplain", "mpeople", "mwear", "mthree", "ndream", "nfam", "nbaby", "nchart", "mdays", "mdeep", "months", "answers", "numberdiary", "reports", "wheel", "solar", "year", "play", "week", "readings",
  "lookmachine", "venusbeauty", "myvenus", "sheet", "closet", "mystyle", "continue", "twin", "saved", "found", "boards", "course", "sos", "plan30", "studio",
  "venus", "compat", "sky3d", "moon", "returns", "twominutes", "lilith", "animal", "pet", "starmap", "flower", "tonight", "birthchart", "chartcouture", "ruler", "evening", "hours", "empty", "sidereal", "transits", "chapter", "goddesses", "line", "feast", "venus-mars", "life", "mercury", "mars",
  "uniform", "mending", "fabrictouch", "pairings", "work", "secrets", "cabin", "guest", "styles", "rituals", "audio", "stains", "question", "vintage", "paths", "words", "houses", "letters", "looks", "auctions", "care", "birthday",
  "compare", "documents", "quiz", "velvet", "tradein", "hunt", "calculators", "energies", "help", "members", "daywhen", "press", "planets", "twelve", "today", "horoscope", "datenight", "shipping",
  // The headings of the account (N100).
  "orders", "profile", "passports", "wishlist", "sizes", "certificates", "messages", "community", "club", "addresses", "devices", "reminders", "privacy", "trash", "settings", "skytime",
  // The ideas of 29/12 (N102).
  "month", "retro", "moons", "degree", "hourfind", "ribbon", "voicebook", "letterarc", "pairs", "ages", "weekspread", "deskcard", "deckmatch", "tarotrooms", "fivepieces", "neckline", "dressfor", "bedroom", "occasions", "handwritten", "threeset", "piecestory", "offer", "a4", "monthpiece", "othersize", "searchmine", "archive", "offline", "speaknote", "strip", "mostsaved", "bookclub", "askeditor", "labels", "soundcheck",
  // The Matrix and the stylist (N103).
  "arcstyle", "yearcode", "programs", "consult", "consult-online", "consult-home", "consult-shopping", "consult-look",
] as const;
export type TilePic = (typeof TILE_PIC_KEYS)[number];

/** The picture of a key («tile.moon», «open.day», «planet.venus») for client components: an own upload, else the ready file. */
export const mediaPic = (media: Record<string, string> | undefined, key?: string): string | undefined =>
  !key ? undefined : media?.[key] ?? (key.startsWith("tile.") ? `/gen/tiles/${key.slice(5)}.jpg` : undefined);

/** The picture of a page opening: a key of «Page openings», or a tile («tile.planets»). */
export const headPic = (media: Record<string, string>, pic: string): string | undefined => (pic.startsWith("tile.") ? media[pic] ?? `https://houseofvenus.pl/gen/tiles/${pic.slice(5)}.jpg` : media[`open.${pic}`]);

/** The tools of the HOV APP whose page on the site already has its own opening picture: the same one in the app. */
const APP_OPEN: Record<string, string> = {
  library: "library", ntwo: "two", npast: "past", nweek: "week", mproject: "project", five: "five", nagenda: "agenda", nmissing: "missing", nhour: "hour", venusschool: "school", portrait: "portrait", venuslooks: "looks",
  colours: "colours", "my-book": "book", "for-you": "gift", start: "start", aspects: "aspects", together: "together", famous: "famous", homeaway: "homeaway", yhouse: "yearhouse", mreturn: "moonreturn", world: "world", "sun-rising": "rising",
  generations: "generations", mother: "mother", diary: "diary", season: "season", day: "day", travel: "travel", images: "images", family: "family", homeNumber: "home", buy: "buy", "year-cards": "year", change: "change",
};
/** The others whose tile has another name. */
const APP_TILE: Record<string, TilePic> = { mprog: "programs", stylist: "consult", ask: "askeditor", books: "bookclub", loved: "mostsaved", pocket: "offline", pieceMonth: "monthpiece", hardDays: "occasions", venusBedroom: "bedroom", dressFor: "dressfor", faceLines: "neckline", fivePieces: "fivepieces", tpairs: "pairs", tages: "ages", tweek: "weekspread", tdesk: "deskcard", tmatch: "deckmatch", numbers: "calculators", matrix: "mymatrix", "my-tarot": "mytarot", "my-matrix": "energies", numberdiary: "numberdiary", "my-style": "mystyle", suitcase: "tradein", scanner: "hunt", fitting: "compare", jupiter: "planets", twoMinutes: "twominutes", fabricTouch: "fabrictouch", skymonth: "month", retrograde: "retro", pmoons: "moons", sundegree: "degree", hourfinder: "hourfind", nnine: "ribbon", maloud: "voicebook", mletter: "letterarc" };
export function appPic(key: string): string | undefined {
  if (APP_OPEN[key]) return `open.${APP_OPEN[key]}`;
  const k = APP_TILE[key] ?? key;
  return (TILE_PIC_KEYS as readonly string[]).includes(k) ? `tile.${k}` : undefined;
}

/** The tiles of the site (lib/page-look TILE_HREF): the opening of their page, or their own picture. The rest keep the picture of components/ui/tiles.ts. */
export const SITE_TILE: Record<string, string> = {
  compare: "tile.compare", colours: "open.colours", sold: "open.sold", auctions: "tile.auctions", looks: "tile.looks", care: "tile.care", tradein: "tile.tradein", velvet: "tile.velvet", hunt: "tile.hunt", quiz: "tile.quiz", wardrobe: "tile.closet", birthday: "tile.birthday", icons: "open.icons", dateNight: "tile.datenight", together: "open.together",
  today: "tile.today", horoscope: "tile.horoscope", planets: "tile.planets", houses: "tile.twelve", calendar: "open.calendar", glossary: "open.glossary", tonight: "tile.tonight", birthChart: "tile.birthchart", chartCouture: "tile.chartcouture", worldMap: "open.world", moonReturn: "open.moonreturn", yearHouse: "open.yearhouse", homeAway: "open.homeaway", generations: "open.generations", eveningPage: "tile.evening", ruler: "tile.ruler", hours: "tile.hours", emptyHouses: "tile.empty", sidereal: "tile.sidereal", transitDiary: "tile.transits", venusChapter: "tile.chapter", goddesses: "tile.goddesses", seasonChange: "open.change", sunRising: "open.rising",
  arcStyle: "tile.arcstyle", yearCode: "tile.yearcode", matrixPrograms: "tile.programs", styleConsult: "tile.consult", numbersCouture: "tile.numcouture", matrixCouture: "tile.matcouture", matrixFive: "open.five", deckPage: "tile.decks", cardPhotos: "tile.memories", plainPortrait: "tile.mplain", arcPeople: "tile.mpeople", birthHour: "open.hour", missingWear: "open.missing", yearAgenda: "open.agenda", numberTwo: "open.two", numberPast: "open.past", numberWeek: "open.week", matrixWear: "tile.mwear", matrixProject: "open.project", threeTongues: "tile.mthree", numberDreams: "tile.ndream", numberFamily: "tile.nfam", numberBaby: "tile.nbaby", numberChart: "tile.nchart", matrixDays: "tile.mdays", matrixDeep: "tile.mdeep", dayWhen: "tile.daywhen", tripMode: "open.travel", answerDeck: "tile.answers", imageSpread: "open.images", familyMatrix: "open.family", homeNumber: "open.home",
  court: "tile.court", notebook: "tile.notebook", foolRoad: "tile.fool", myBook: "open.book", giftPage: "open.gift", startHere: "open.start", youCards: "tile.you", yearCards: "open.year", buyOrNot: "open.buy", oneLine: "tile.line", feast: "tile.feast", venusMars: "tile.venus-mars", lifeLine: "tile.life", myMercury: "tile.mercury", myMars: "tile.mars", pairings: "tile.pairings", fabricTouch: "tile.fabrictouch", mending: "tile.mending", uniform: "tile.uniform", work: "tile.work", secrets: "tile.secrets", mother: "open.mother", cabin: "tile.cabin", guest: "tile.guest", styles: "tile.styles", season: "open.season", after: "tile.after", live: "tile.live", numberDiary: "tile.numberdiary",
  moonSign: "tile.moon", returns: "tile.returns", lilith: "tile.lilith", chinese: "tile.animal", pet: "tile.pet", starMap: "tile.starmap", flower: "tile.flower", tarotCouture: "tile.couture", tarotLibrary: "open.library", energies: "tile.energies", numbers: "tile.numcourse", calculators: "tile.calculators", readings: "tile.readings",
  skyMonth: "tile.month", retroPages: "tile.retro", peopleMoons: "tile.moons", sunDegree: "tile.degree", hourFinder: "tile.hourfind", nineRibbon: "tile.ribbon", matrixAloud: "tile.voicebook", arcLetter: "tile.letterarc",
  fivePieces: "tile.fivepieces", faceLines: "tile.neckline", dressFor: "tile.dressfor", venusBedroom: "tile.bedroom", hardDays: "tile.occasions", pairPages: "tile.pairs", threeAges: "tile.ages", weekSpread: "tile.weekspread", deskCard: "tile.deskcard", deckMatch: "tile.deckmatch",
  stains: "tile.stains", vintageNear: "tile.vintage", paths: "tile.paths", fashionWords: "tile.words", fashionHouses: "tile.houses", mostSaved: "tile.mostsaved", bookClub: "tile.bookclub", askEditors: "tile.askeditor", labelBook: "tile.labels", readerLetters: "tile.letters", weekQuestion: "tile.question", podcast: "open.podcast", members: "tile.members", shipping: "tile.shipping", documents: "tile.documents", help: "tile.help", extra: "open.extra", news: "open.news",
};
