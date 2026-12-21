import { createPublicClient } from "./supabase/public";
import type { Arcanum } from "./tarot";

/** A tarot deck: the house deck, the 1909 classic, or one made in the dashboard. */
export type Deck = {
  slug: string;
  name: Record<string, string>;
  description: Record<string, string>;
  cover: string | null;
  back: string | null;
  cards: Record<string, string>;
  /** Names of the cards of this deck, by arcanum (empty = the classic name). The house deck keeps its own names. */
  titles?: Record<string, Partial<Record<"pl" | "en" | "it", string>>> | null;
  builtin: boolean;
  active: boolean;
  is_default: boolean;
  sort: number;
};

export const MAX_ACTIVE_DECKS = 3;

const FALLBACK: Deck[] = [
  { slug: "venus", name: { en: "Venus Tarot", pl: "Tarot Wenus", it: "Tarocchi di Venere" }, description: {}, cover: "/media/tarot/03.jpg", back: null, cards: {}, builtin: true, active: true, is_default: true, sort: 10 },
];

export async function getDecks(): Promise<Deck[]> {
  try {
    const { data, error } = await createPublicClient().from("tarot_decks").select("*").order("sort").order("slug");
    if (error || !data?.length) return FALLBACK;
    return data as Deck[];
  } catch {
    return FALLBACK;
  }
}

/** The decks visitors can choose from: the default first, then the other active ones, three at most. */
export function pickable(decks: Deck[], limit = MAX_ACTIVE_DECKS) {
  const def = decks.find((d) => d.is_default) ?? decks[0]!;
  const all = [def, ...decks.filter((d) => d.active && d.slug !== def.slug)];
  return limit > 0 ? all.slice(0, limit) : all;
}

/** The house deck: the only one whose cards carry the house names («The Atelier», «The Silk Veil»…). */
export const isHouse = (deck?: { slug: string } | null) => !deck || deck.slug === "venus";
/** The ready decks print number and name on the card itself, so nothing is written over the picture. */
export const isPrinted = (deck?: { slug: string; builtin?: boolean } | null) => !!deck && !isHouse(deck) && (deck.builtin === true || CLASSIC_DECKS.includes(deck.slug));
/** Numbers printed on the ready decks (1909 order): Justice is XI, Strength VIII, the Fool 0. */
const PRINTED_MARK: Record<number, string> = { 8: "XI", 11: "VIII", 22: "0" };

/** The chosen deck laid over the arcana: its pictures, the names of its cards and the numbers printed on them. */
export function withDeck(arcana: Arcanum[], deck: Deck | undefined): Arcanum[] {
  if (!deck) return arcana;
  const house = isHouse(deck);
  const printed = isPrinted(deck);
  return arcana.map((a) => {
    const own = deck.titles?.[String(a.n)];
    const base = house ? a.title : a.name;
    const title = { pl: own?.pl?.trim() || base.pl, en: own?.en?.trim() || base.en, it: own?.it?.trim() || base.it };
    const image = (deck.slug === "rws" ? RWS_HD[a.n] : undefined) ?? deck.cards?.[String(a.n)] ?? a.image;
    return { ...a, title, image, mark: printed ? PRINTED_MARK[a.n] : undefined };
  });
}

/**
 * Golden Dawn attributions: which sign or planet each arcanum speaks for. Signs link the card to
 * the shop's Venus filter; planets to the Venus guide.
 */
export const ARCANUM_SKY: Record<number, { sign?: string; planet?: string; element?: string }> = {
  1: { planet: "mercury" }, 2: { planet: "moon" }, 3: { planet: "venus" }, 4: { sign: "aries" }, 5: { sign: "taurus" },
  6: { sign: "gemini" }, 7: { sign: "cancer" }, 8: { sign: "leo" }, 9: { sign: "virgo" }, 10: { planet: "jupiter" },
  11: { sign: "libra" }, 12: { element: "water" }, 13: { sign: "scorpio" }, 14: { sign: "sagittarius" }, 15: { sign: "capricorn" },
  16: { planet: "mars" }, 17: { sign: "aquarius" }, 18: { sign: "pisces" }, 19: { planet: "sun" }, 20: { element: "fire" },
  21: { planet: "saturn" }, 22: { element: "air" },
};

/** Classic decks print their own frame and English name: show them whole, never with the house caption. */
export const CLASSIC_DECKS = ["rws"];
export const isClassic = (deck?: { slug: string } | null) => !!deck && CLASSIC_DECKS.includes(deck.slug);
/** Card proportions per deck (width / height). The 1909 cards are narrower than the house cards. */
export const deckRatio = (deck?: { slug: string } | null) => (deck?.slug === "rws" ? 0.57 : 2 / 3);

/** Public-domain high resolution scans of the 1909 Rider–Waite–Smith deck (Wikimedia Commons). */
export const RWS_HD: Record<number, string> = {
  1: "https://upload.wikimedia.org/wikipedia/commons/d/de/RWS_Tarot_01_Magician.jpg",
  2: "https://upload.wikimedia.org/wikipedia/commons/8/88/RWS_Tarot_02_High_Priestess.jpg",
  3: "https://upload.wikimedia.org/wikipedia/commons/d/d2/RWS_Tarot_03_Empress.jpg",
  4: "https://upload.wikimedia.org/wikipedia/commons/c/c3/RWS_Tarot_04_Emperor.jpg",
  5: "https://upload.wikimedia.org/wikipedia/commons/8/8d/RWS_Tarot_05_Hierophant.jpg",
  6: "https://upload.wikimedia.org/wikipedia/commons/3/3a/TheLovers.jpg",
  7: "https://upload.wikimedia.org/wikipedia/commons/9/9b/RWS_Tarot_07_Chariot.jpg",
  8: "https://upload.wikimedia.org/wikipedia/commons/e/e0/RWS_Tarot_11_Justice.jpg",
  9: "https://upload.wikimedia.org/wikipedia/commons/4/4d/RWS_Tarot_09_Hermit.jpg",
  10: "https://upload.wikimedia.org/wikipedia/commons/3/3c/RWS_Tarot_10_Wheel_of_Fortune.jpg",
  11: "https://upload.wikimedia.org/wikipedia/commons/f/f5/RWS_Tarot_08_Strength.jpg",
  12: "https://upload.wikimedia.org/wikipedia/commons/2/2b/RWS_Tarot_12_Hanged_Man.jpg",
  13: "https://upload.wikimedia.org/wikipedia/commons/d/d7/RWS_Tarot_13_Death.jpg",
  14: "https://upload.wikimedia.org/wikipedia/commons/f/f8/RWS_Tarot_14_Temperance.jpg",
  15: "https://upload.wikimedia.org/wikipedia/commons/5/55/RWS_Tarot_15_Devil.jpg",
  16: "https://upload.wikimedia.org/wikipedia/commons/5/53/RWS_Tarot_16_Tower.jpg",
  17: "https://upload.wikimedia.org/wikipedia/commons/d/db/RWS_Tarot_17_Star.jpg",
  18: "https://upload.wikimedia.org/wikipedia/commons/7/7f/RWS_Tarot_18_Moon.jpg",
  19: "https://upload.wikimedia.org/wikipedia/commons/1/17/RWS_Tarot_19_Sun.jpg",
  20: "https://upload.wikimedia.org/wikipedia/commons/d/dd/RWS_Tarot_20_Judgement.jpg",
  21: "https://upload.wikimedia.org/wikipedia/commons/f/ff/RWS_Tarot_21_World.jpg",
  22: "https://upload.wikimedia.org/wikipedia/commons/9/90/RWS_Tarot_00_Fool.jpg",
};
/** Local copy used when a remote scan cannot be loaded. */
export const localCard = (src: string) => {
  const n = Object.entries(RWS_HD).find(([, u]) => u === src)?.[0];
  // The local files follow the printed numbers: 8 = Strength, 11 = Justice.
  const f = n === "8" ? "11" : n === "11" ? "8" : n;
  return f ? `/media/decks/rws/${f.padStart(2, "0")}.webp` : null;
};
