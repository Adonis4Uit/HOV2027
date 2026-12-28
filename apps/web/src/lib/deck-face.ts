import type { Deck } from "./decks";
import { RWS_HD } from "./decks";
import { deckMinor, FULL_DECKS, minorImage, minorName, RANKS, SUITS, type Suit } from "./minor";
import { ARCANA, type Lang } from "./tarot";

/** The 78 pictures of a deck as the dashboard sees them: 1–22 majors, 23–78 minors. An own deck has only what was put in it. */
export const suitOf = (n: number): { suit: Suit; rank: number } | null => (n > 22 && n < 79 ? { suit: SUITS[Math.floor((n - 23) / 14)]!, rank: RANKS[(n - 23) % 14]! } : null);
export const cardName = (n: number, l: Lang) => { const m = suitOf(n); if (m) return minorName(m.suit, m.rank)[l]; const a = ARCANA.find((x) => x.n === n)!; return `${a.numeral} ${a.full[l]}`; };
type Patches = Record<string, unknown>;
const own = (p: Patches, k: string) => (p[k] as { image?: string } | undefined)?.image;
export function faceOf(deck: Pick<Deck, "slug" | "cards" | "builtin">, n: number, patches: Patches): string | null {
  const put = deck.cards?.[String(n)], m = suitOf(n);
  if (m) return put || (deck.slug === "venus" ? own(patches, `tarot.${m.suit}-${m.rank}`) || minorImage(m.suit, m.rank) : FULL_DECKS.includes(deck.slug) ? deckMinor(deck, m.suit, m.rank, null, false) : null);
  if (deck.slug === "rws" && deck.cards?.[`_${n}`] === undefined) return RWS_HD[n] ?? put ?? null;
  if (put) return put;
  if (deck.slug !== "venus") return null;
  const a = ARCANA.find((x) => x.n === n)!; return own(patches, `tarot.${n}`) || (typeof a.image === "string" ? a.image : a.image.src);
}
/** Was this card changed from the picture the deck came with? */
export const faceChanged = (deck: Pick<Deck, "slug" | "cards" | "builtin">, n: number, patches: Patches) => { const m = suitOf(n); return deck.slug === "venus" ? !!own(patches, m ? `tarot.${m.suit}-${m.rank}` : `tarot.${n}`) : deck.builtin && deck.cards?.[`_${n}`] !== undefined; };
