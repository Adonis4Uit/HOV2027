/** «Why this word» (C37) and «Ten houses, ten stories» (C38): a new one every Monday, by itself or chosen in Admin › Journal (setting «journal_week»). */
export const WORDS = ["plisse", "godet", "trench", "raglan", "cardigan", "tailleur", "redingote", "jabot", "bolero", "tweed", "denim", "decollete", "houndstooth", "chiffon", "dolman", "moire", "corset", "kimono", "smoking", "sequin"] as const;
export const HOUSES = ["fortuny", "lanvin", "vionnet", "chanel", "schiaparelli", "balenciaga", "dior", "modapolska", "pucci", "saintlaurent"] as const;
export type WordKey = (typeof WORDS)[number];
export type HouseKey = (typeof HOUSES)[number];
/** The drawing of each house. */
export const HOUSE_DRAW: Record<HouseKey, string> = { fortuny: "delphos", lanvin: "robe", vionnet: "bias", chanel: "jacket", schiaparelli: "bow", balenciaga: "sack", dior: "newlook", modapolska: "swallow", pucci: "scarf", saintlaurent: "smoking" };

export type JournalWeek = { word: WordKey | null; house: HouseKey | null };
export function normalizeJournalWeek(x: unknown): JournalWeek {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  return { word: WORDS.find((k) => k === o.word) ?? null, house: HOUSES.find((k) => k === o.house) ?? null };
}
/** Weeks since Monday 5 January 1970. */
const week = (now: number) => Math.floor((now / 864e5 - 4) / 7);
export const wordOfWeek = (set: JournalWeek, now = Date.now()): WordKey => set.word ?? WORDS[week(now) % WORDS.length]!;
export const houseOfWeek = (set: JournalWeek, now = Date.now()): HouseKey => set.house ?? HOUSES[week(now) % HOUSES.length]!;
/** Minutes to read or to hear a text (about 140 words a minute, the pace of a voice). */
export const minutesOf = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 140));
