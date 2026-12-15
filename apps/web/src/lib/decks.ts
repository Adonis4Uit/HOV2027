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
export function pickable(decks: Deck[]) {
  const def = decks.find((d) => d.is_default) ?? decks[0]!;
  return [def, ...decks.filter((d) => d.active && d.slug !== def.slug)].slice(0, MAX_ACTIVE_DECKS);
}

/** The deck's images laid over the arcana (cards it lacks keep the house image). */
export function withDeck(arcana: Arcanum[], deck: Deck | undefined): Arcanum[] {
  if (!deck || !Object.keys(deck.cards ?? {}).length) return arcana;
  return arcana.map((a) => (deck.cards[String(a.n)] ? { ...a, image: deck.cards[String(a.n)]! } : a));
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
