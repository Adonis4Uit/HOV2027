import type { IconName } from "@/components/icons/Icon";
import type { FeatureKey } from "./features";

/**
 * Every feature of the HOV APP in four rooms, used by the home «Explore» block and by «More».
 * `t` names the text: "tools.x" = HovApp.today.tools, "more.x" = Extras.app.more, "hub.x" = AppHub.items.
 * `img` is a picture key of Admin › Images (useUiMedia), shown on the highlighted cards.
 */
export type AppCat = "oracle" | "style" | "sky" | "house";
export type AppItem = { key: string; cat: AppCat; href: string; icon: IconName; t: string; feature?: FeatureKey; site?: boolean; img?: string; star?: boolean };
export const APP_CATS: { key: AppCat; icon: IconName; img: string }[] = [
  { key: "oracle", icon: "tarot", img: "kind.complete" },
  { key: "style", icon: "eye", img: "app.wardrobe" },
  { key: "sky", icon: "moon", img: "moon.4" },
  { key: "house", icon: "atelier", img: "decor.salon-room" },
];
export const APP_ITEMS: AppItem[] = [
  { key: "tarot", cat: "oracle", href: "/hovapp/oracle#tarot", icon: "tarot", t: "tools.tarot", img: "kind.astral" },
  { key: "minor", cat: "oracle", href: "/hovapp/oracle#minor", icon: "tarot", t: "more.minor", feature: "appMinor", img: "decor.letters" },
  { key: "matrix", cat: "oracle", href: "/hovapp/oracle#matrix", icon: "matrix", t: "tools.matrix", img: "kind.matrix", star: true },
  { key: "numbers", cat: "oracle", href: "/hovapp/oracle#numbers", icon: "numerology", t: "tools.numbers", img: "kind.numerology" },
  { key: "numcourse", cat: "oracle", href: "/hovapp/course/numbers", icon: "journal", t: "more.numcourse", feature: "numbersCourse", img: "kind.numerology", star: true },
  { key: "after", cat: "oracle", href: "/hovapp/after", icon: "tarot", t: "more.after", feature: "cameTrue", img: "decor.letters", star: true },
  { key: "season", cat: "oracle", href: "/hovapp/season", icon: "tarot", t: "more.season", feature: "seasonSpread", img: "kind.astral", star: true },
  { key: "numberdiary", cat: "oracle", href: "/hovapp/numbers", icon: "numerology", t: "more.numberdiary", feature: "numberDiary", img: "kind.numerology", star: true },
  { key: "months", cat: "oracle", href: "/hovapp/months", icon: "matrix", t: "more.months", feature: "twelveMonths", img: "kind.matrix", star: true },
  { key: "reports", cat: "oracle", href: "/hovapp/reports", icon: "journal", t: "more.reports", feature: "appReports", img: "kind.complete", star: true },
  { key: "wheel", cat: "oracle", href: "/hovapp/wheel", icon: "ascendant", t: "more.wheel", feature: "natalWheel", img: "decor.orrery" },
  { key: "solar", cat: "oracle", href: "/hovapp/solar", icon: "sun", t: "more.solar", feature: "solarReturn", img: "planet.sun", star: true },
  { key: "diary", cat: "oracle", href: "/hovapp/diary", icon: "tarot", t: "more.diary", feature: "cardDiary", img: "decor.letters" },
  { key: "year", cat: "oracle", href: "/hovapp/year", icon: "star", t: "more.year", feature: "myYear", img: "decor.coupes", star: true },
  { key: "play", cat: "oracle", href: "/hovapp/play", icon: "star", t: "more.play", feature: "playRoom", img: "decor.coupes", star: true },
  { key: "week", cat: "oracle", href: "/hovapp/week", icon: "moon", t: "more.week", feature: "weekRecap", img: "moon.4" },
  { key: "readings", cat: "oracle", href: "/hovapp/me#readings", icon: "reading", t: "tools.readings", img: "kind.astral" },
  { key: "venuslooks", cat: "style", href: "/hovapp/venus/looks", icon: "shop", t: "more.venuslooks", feature: "venusLooks", img: "planet.venus", star: true },
  { key: "lookmachine", cat: "style", href: "/hovapp/venus/machine", icon: "star", t: "more.lookmachine", feature: "lookMachine", img: "app.wardrobe", star: true },
  { key: "venusbeauty", cat: "style", href: "/hovapp/venus/beauty", icon: "eye", t: "more.venusbeauty", feature: "venusBeauty", img: "planet.venus", star: true },
  { key: "venusschool", cat: "style", href: "/hovapp/venus/school", icon: "journal", t: "more.venusschool", feature: "venusSchool", img: "planet.venus", star: true },
  { key: "portrait", cat: "style", href: "/hovapp/portrait", icon: "ascendant", t: "more.portrait", feature: "portrait", img: "planet.venus", star: true },
  { key: "myvenus", cat: "style", href: "/hovapp/venus/mine", icon: "venus", t: "more.myvenus", feature: "myVenus", img: "planet.venus", star: true },
  { key: "sheet", cat: "style", href: "/hovapp/sheet", icon: "venus", t: "more.sheet", feature: "styleSheet", img: "app.wardrobe", star: true },
  { key: "closet", cat: "style", href: "/hovapp/closet", icon: "shop", t: "more.closet", feature: "closet", img: "lab.wardrobe", star: true },
  { key: "scanner", cat: "style", href: "/hovapp/scanner", icon: "eye", t: "tools.scanner", img: "app.self", star: true },
  { key: "fitting", cat: "style", href: "/hovapp/fitting", icon: "users", t: "hub.fitting", img: "app.fitting" },
  { key: "twin", cat: "style", href: "/hovapp/twin", icon: "venus", t: "more.twin", feature: "venusTwin", img: "planet.venus", star: true },
  { key: "saved", cat: "style", href: "/hovapp/saved", icon: "heart", t: "more.saved", feature: "savedAll", img: "decor.trunk", star: true },
  { key: "boards", cat: "style", href: "/hovapp/boards", icon: "heart", t: "more.boards", feature: "moodBoards", img: "lab.wardrobe" },
  { key: "course", cat: "style", href: "/hovapp/course", icon: "journal", t: "more.course", feature: "styleCourse", img: "guide.sizes" },
  { key: "sos", cat: "style", href: "/hovapp/sos", icon: "star", t: "more.sos", feature: "sosCard", img: "lab.wardrobe", star: true },
  { key: "plan30", cat: "style", href: "/hovapp/plan", icon: "check", t: "more.plan", feature: "plan30", img: "app.wardrobe", star: true },
  { key: "suitcase", cat: "style", href: "/hovapp/suitcase", icon: "shop", t: "more.suitcase", feature: "suitcase", img: "decor.trunk" },
  { key: "studio", cat: "style", href: "/hovapp/studio", icon: "upload", t: "more.studio", feature: "storyCards", img: "lab.certificate" },
  { key: "aspects", cat: "sky", href: "/hovapp/aspects", icon: "star", t: "more.aspects", feature: "aspectPages", img: "decor.orrery" },
  { key: "venus", cat: "sky", href: "/hovapp/venus", icon: "venus", t: "hub.venus", img: "planet.venus-pendant" },
  { key: "compat", cat: "sky", href: "/hovapp/venus#compat", icon: "heart", t: "tools.compat", img: "lab.datenight" },
  { key: "sky3d", cat: "sky", href: "/hovapp/sky", icon: "moon", t: "more.sky", feature: "appSky", img: "decor.orrery", star: true },
  { key: "moon", cat: "sky", href: "/hovapp/moon", icon: "moon", t: "more.moon", feature: "moonSign", img: "moon.4", star: true },
  { key: "returns", cat: "sky", href: "/hovapp/returns", icon: "venus", t: "more.returns", feature: "planetReturns", img: "planet.saturn", star: true },
  { key: "lilith", cat: "sky", href: "/hovapp/lilith", icon: "moon", t: "more.lilith", feature: "lilithChiron", img: "decor.night-window", star: true },
  { key: "animal", cat: "sky", href: "/hovapp/animal", icon: "star", t: "more.animal", feature: "chineseVenus", img: "lab.wardrobe", star: true },
  { key: "pet", cat: "sky", href: "/hovapp/pet", icon: "heart", t: "more.pet", feature: "petChart", img: "lab.club", star: true },
  { key: "starmap", cat: "sky", href: "/hovapp/starmap", icon: "star", t: "more.starmap", feature: "starMap", img: "decor.orrery", star: true },
  { key: "flower", cat: "sky", href: "/hovapp/flower", icon: "gift", t: "more.flower", feature: "birthFlower", img: "decor.coupes", star: true },
  { key: "rituals", cat: "sky", href: "/hovapp/rituals", icon: "moon", t: "more.rituals", feature: "rituals", img: "moon.0", star: true },
  { key: "audio", cat: "sky", href: "/hovapp/audio", icon: "star", t: "more.audio", feature: "weeklyAudio", img: "decor.night-window" },
  { key: "stains", cat: "style", href: "/hovapp/stains", icon: "drops", t: "more.stains", feature: "stainAid", img: "guide.care", star: true },
  { key: "question", cat: "house", href: "/hovapp/question", icon: "users", t: "more.question", feature: "weekQuestion", img: "decor.salon-room", star: true },
  { key: "vintage", cat: "house", href: "/hovapp/vintage", icon: "search", t: "more.vintage", feature: "vintageNear", img: "decor.trunk", star: true },
  { key: "paths", cat: "house", href: "/hovapp/paths", icon: "journal", t: "more.paths", feature: "readingPaths", img: "decor.letters", star: true },
  { key: "looks", cat: "house", href: "/looks", icon: "users", t: "more.looks", feature: "lookOfWeek", site: true, img: "lab.club" },
  { key: "auctions", cat: "house", href: "/auctions", icon: "star", t: "more.auctions", feature: "auction", site: true, img: "decor.trunk" },
  { key: "care", cat: "house", href: "/care", icon: "atelier", t: "more.care", feature: "careGuide", site: true, img: "guide.care" },
  { key: "birthday", cat: "house", href: "/birthday", icon: "gift", t: "more.birthday", feature: "birthdaySurprise", site: true, img: "decor.coupes" },
];
