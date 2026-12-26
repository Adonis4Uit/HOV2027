/** F47 «Where do I begin?»: four questions and the pages they lead to. Names, pictures and switches of the pages are the ones of the tiles (lib/page-look.ts). */
import type { TileKey } from "./page-look";
export const START_Q = { why: ["me", "decide", "wear", "other"], time: ["min", "quarter", "evening"], likes: ["cards", "numbers", "sky", "clothes"], know: ["none", "date", "full"] } as const;
export type StartQ = keyof typeof START_Q;
export const START_STEPS = Object.keys(START_Q) as StartQ[];
export type StartAnswers = Record<StartQ, string>;
type Row = { k: TileKey; why: string; time: 0 | 1 | 2; likes: string; know: 0 | 1 | 2; /** Address in the HOV APP when no tool of the app has this switch. */ app?: string };
const r = (k: TileKey, why: string, time: 0 | 1 | 2, likes: string, know: 0 | 1 | 2, app?: string): Row => ({ k, why, time, likes, know, app });
export const START_PAGES: Row[] = [
  r("youCards", "me", 1, "cards", 1), r("tarot", "decide", 1, "cards", 0, "/hovapp/oracle#tarot"), r("imageSpread", "me decide", 0, "cards", 0), r("buyOrNot", "wear decide", 0, "cards", 0), r("foolRoad", "me", 2, "cards", 0), r("season", "decide", 1, "cards", 0), r("live", "other", 2, "cards", 0), r("tarotCouture", "wear", 1, "cards", 0), r("answerDeck", "decide", 0, "cards", 0), r("court", "other", 1, "cards", 0), r("tarotLibrary", "me", 2, "cards", 0),
  r("matrixFive", "me", 0, "numbers", 1), r("numberChart", "me", 1, "numbers", 1), r("matrixDeep", "me decide", 2, "numbers", 1), r("numberWeek", "decide", 0, "numbers", 1), r("numberTwo", "other", 1, "numbers", 1), r("familyMatrix", "other", 2, "numbers", 1), r("matrixWear", "wear", 0, "numbers", 1), r("numbersCouture", "wear", 1, "numbers", 1), r("numberPast", "me", 2, "numbers", 1), r("numberBaby", "other", 1, "numbers", 0), r("numberDreams", "me decide", 0, "numbers", 0), r("matrixCouture", "wear", 2, "numbers", 1), r("homeNumber", "other me", 0, "numbers", 0),
  r("passport", "me wear", 0, "sky clothes", 1, "/hovapp/venus"), r("moonSign", "me", 0, "sky", 1), r("birthChart", "me", 2, "sky", 2), r("sunRising", "me", 1, "sky", 2), r("jupiter", "decide", 0, "sky", 1), r("transitDiary", "decide", 2, "sky", 1), r("together", "other", 1, "sky", 1), r("starMap", "other", 1, "sky", 0), r("flower", "other", 0, "sky", 0), r("tonight", "me other", 0, "sky", 0), r("chartCouture", "wear", 1, "sky", 2), r("horoscope", "decide me", 0, "sky", 0),
  r("quiz", "me wear", 0, "clothes", 0), r("colours", "wear", 0, "clothes", 0), r("styles", "wear me", 2, "clothes", 0), r("cabin", "wear decide", 1, "clothes", 1), r("uniform", "wear decide", 0, "clothes", 1), r("venusMars", "me other", 1, "clothes sky", 1), r("gifts", "other", 0, "clothes", 0), r("mother", "other", 1, "clothes", 1), r("goddesses", "me", 1, "clothes sky", 0), r("shop", "wear", 1, "clothes", 0), r("guest", "other", 0, "clothes", 1),
];
export type StartPage = Row & { href: string; img: string };
/** The pages from the most fitting on; never one that asks more than she knows. */
export function startRank(list: StartPage[], a: StartAnswers): StartPage[] {
  const time = (START_Q.time as readonly string[]).indexOf(a.time), know = (START_Q.know as readonly string[]).indexOf(a.know), has = (s: string, v: string) => s.split(" ").includes(v);
  return list.filter((x) => x.know <= know).map((x, i) => ({ x, i, s: (has(x.likes, a.likes) ? 6 : 0) + (has(x.why, a.why) ? 5 : 0) + [2, 1, -2][Math.abs(x.time - time)]! + (know && x.know === know ? 0.5 : 0) })).sort((p, q) => q.s - p.s || p.i - q.i).map((p) => p.x);
}
