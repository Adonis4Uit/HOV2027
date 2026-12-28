import { homeUrl } from "./home-url";
import { createPublicClient } from "./supabase/public";
import { bothNames } from "./both-names";
import { hasMinors } from "./minor";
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
    return (data as Deck[]).map((d) => ({ ...d, cover: homeUrl(d.cover), back: homeUrl(d.back) }));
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

/** A deck of 78: the two ready ones, and an own deck whose 56 minor cards are all there (E9). The minors live in `cards` too, as 23–78. */
export const isFull = (deck?: Pick<Deck, "slug" | "cards"> | null) => !deck || hasMinors(deck.slug) || Array.from({ length: 56 }, (_, i) => deck.cards?.[String(i + 23)]).every(Boolean);

/** The house deck: the only one whose cards carry the house names («The Atelier», «The Silk Veil»…). */
export const isHouse = (deck?: { slug: string } | null) => !deck || deck.slug === "venus";
/** The ready decks print number and name on the card itself, so nothing is written over the picture. */
export const isPrinted = (deck?: { slug: string; builtin?: boolean } | null) => !!deck && !isHouse(deck) && (deck.builtin === true || CLASSIC_DECKS.includes(deck.slug));
/** Numbers printed on the ready decks (1909 order): Justice is XI, Strength VIII, the Fool 0. */
const PRINTED_MARK: Record<number, string> = { 8: "XI", 11: "VIII", 22: "0" };
/** The two older decks keep the old order (Justice VIII, Strength XI), like the site: nothing to change but the Fool, who has no number in Marseille and a 0 in the Sola-Busca. */
const OLD_ORDER: Record<string, Record<number, string>> = { marseille: { 22: "" }, "sola-busca": { 22: "0" } };

/** The chosen deck laid over the arcana: its pictures, the names of its cards and the numbers printed on them. */
export function withDeck(arcana: Arcanum[], deck: Deck | undefined): Arcanum[] {
  if (!deck) return arcana;
  const house = isHouse(deck);
  const printed = isPrinted(deck);
  return arcana.map((a) => {
    const own = deck.titles?.[String(a.n)];
    const base = house ? a.title : a.name;
    const title = { pl: own?.pl?.trim() || base.pl, en: own?.en?.trim() || base.en, it: own?.it?.trim() || base.it };
    const image = (deck.slug === "rws" && deck.cards?.[`_${a.n}`] === undefined ? RWS_HD[a.n] : undefined) ?? deck.cards?.[String(a.n)] ?? a.image;
    return { ...a, title, full: bothNames(title, a.name), image, mark: printed ? (OLD_ORDER[deck.slug] ?? PRINTED_MARK)[a.n] : undefined };
  });
}

/**
 * Golden Dawn attributions: which sign or planet each arcanum speaks for. Signs link the card to
 * the shop's Venus filter; planets to the Venus guide.
 */
export const ARCANUM_SKY: Record<number, { sign?: string; planet?: string; element?: string }> = {
  1: { planet: "mercury" }, 2: { planet: "moon" }, 3: { planet: "venus" }, 4: { sign: "aries" }, 5: { sign: "taurus" },
  6: { sign: "gemini" }, 7: { sign: "cancer" }, 8: { sign: "libra" }, 9: { sign: "virgo" }, 10: { planet: "jupiter" },
  11: { sign: "leo" }, 12: { element: "water" }, 13: { sign: "scorpio" }, 14: { sign: "sagittarius" }, 15: { sign: "capricorn" },
  16: { planet: "mars" }, 17: { sign: "aquarius" }, 18: { sign: "pisces" }, 19: { planet: "sun" }, 20: { element: "fire" },
  21: { planet: "saturn" }, 22: { element: "air" },
};

/** Classic decks print their own frame and English name: show them whole, never with the house caption. */
export const CLASSIC_DECKS = ["rws", "marseille", "sola-busca"];
export const isClassic = (deck?: { slug: string } | null) => !!deck && CLASSIC_DECKS.includes(deck.slug);
/** Card proportions per deck (width / height). The old cards are narrower than our own. */
const RATIO: Record<string, number> = { rws: 0.57, marseille: 0.545, "sola-busca": 0.54 };
export const deckRatio = (deck?: { slug: string } | null) => RATIO[deck?.slug ?? ""] ?? 2 / 3;

/** The 1909 Rider–Waite–Smith cards (public domain, scans from Wikimedia Commons), kept on our own site since 22/12:
 * the files follow the numbers printed on the cards (8 = Strength, 11 = Justice). */
const rwsFile = (n: number) => String(n === 8 ? 11 : n === 11 ? 8 : n).padStart(2, "0");
export const RWS_HD: Record<number, string> = Object.fromEntries(Array.from({ length: 22 }, (_, i) => [i + 1, `/media/decks/rws/hd/${rwsFile(i + 1)}.webp`]));
/** The smaller copy, used when the large one cannot be loaded. */
export const localCard = (src: string) => (src.startsWith("/media/decks/rws/hd/") || src.startsWith("/files/decks/") && src.includes("/hd/") ? src.replace("/hd/", "/") : null);
/** Ready files of our own: sent as they are, without waiting for the image optimiser. */
export const isReadyCard = (src: unknown): src is string => typeof src === "string" && (src.startsWith("/media/decks/") || src.startsWith("/files/decks/"));
