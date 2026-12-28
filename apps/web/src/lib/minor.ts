import type { Sign } from "@hov/astro/zodiac";
import type { Lang } from "./tarot";

/**
 * The 56 minor arcana: suits, numbers, names, sky. The long texts are in minor-texts.json, read only on the server
 * (lib/minor-server.ts), together with the changes made in Admin › Oracle › Minor arcana (site_content «tarot.cups-1»).
 */
export type T3 = Record<Lang, string>;
export const SUITS = ["cups", "wands", "pentacles", "swords"] as const;
export type Suit = (typeof SUITS)[number];
export const RANKS = Array.from({ length: 14 }, (_, i) => i + 1);

const t = (pl: string, en: string, it: string): T3 => ({ pl, en, it });
export const SUIT: Record<Suit, { /** Nominative, for tabs. */ name: T3; /** «of cups». */ of: T3; element: "water" | "fire" | "earth" | "air"; signs: Sign[]; palette: [string, string, string]; glow: string }> = {
  cups: { name: t("Kielichy", "Cups", "Coppe"), of: t("Kielichów", "of Cups", "di Coppe"), element: "water", signs: ["cancer", "scorpio", "pisces"], palette: ["#6FA3B5", "#D9C7A8", "#2C4A5E"], glow: "#3D7186" },
  wands: { name: t("Buławy", "Wands", "Bastoni"), of: t("Buław", "of Wands", "di Bastoni"), element: "fire", signs: ["aries", "leo", "sagittarius"], palette: ["#C9562B", "#E3B04B", "#4A2A1B"], glow: "#9A4323" },
  pentacles: { name: t("Denary", "Pentacles", "Denari"), of: t("Denarów", "of Pentacles", "di Denari"), element: "earth", signs: ["taurus", "virgo", "capricorn"], palette: ["#7A8B4F", "#C6A15B", "#3B3A2A"], glow: "#66753C" },
  swords: { name: t("Miecze", "Swords", "Spade"), of: t("Mieczy", "of Swords", "di Spade"), element: "air", signs: ["gemini", "libra", "aquarius"], palette: ["#9FB0BF", "#E8E6E1", "#3A4657"], glow: "#5D7187" },
};
const RANK: T3[] = [
  t("As", "Ace", "Asso"), t("Dwójka", "Two", "Due"), t("Trójka", "Three", "Tre"), t("Czwórka", "Four", "Quattro"), t("Piątka", "Five", "Cinque"), t("Szóstka", "Six", "Sei"), t("Siódemka", "Seven", "Sette"),
  t("Ósemka", "Eight", "Otto"), t("Dziewiątka", "Nine", "Nove"), t("Dziesiątka", "Ten", "Dieci"), t("Paź", "Page", "Fante"), t("Rycerz", "Knight", "Cavaliere"), t("Królowa", "Queen", "Regina"), t("Król", "King", "Re"),
];
export const RANK_MARK = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "", "", "", ""];
export const minorName = (s: Suit, r: number): T3 => ({ pl: `${RANK[r - 1]!.pl} ${SUIT[s].of.pl}`, en: `${RANK[r - 1]!.en} ${SUIT[s].of.en}`, it: `${RANK[r - 1]!.it} ${SUIT[s].of.it}` });
export const rankName = (r: number): T3 => RANK[r - 1]!;

export const minorSlug = (s: Suit, r: number) => `${s}-${r}`;
export function parseMinor(slug: string): { suit: Suit; rank: number } | null {
  const m = /^(cups|wands|pentacles|swords)-(\d{1,2})$/.exec(slug);
  const r = m ? Number(m[2]) : 0;
  return m && r >= 1 && r <= 14 && String(r) === m[2] ? { suit: m[1] as Suit, rank: r } : null;
}

/** The 1909 Rider–Waite–Smith cards (public domain, scans from Wikimedia Commons), in the site's own file storage. */
const file = (deck: string, s: Suit, r: number, small: boolean) => `/files/decks/${deck}/${small ? "" : "hd/"}${s}-${String(r).padStart(2, "0")}.webp`;
/** The house's own cards (made by the owner, on the site since 23/12), 2:3. */
export const minorImage = (s: Suit, r: number, small = false) => file("venus", s, r, small);
/** The 1909 cards, for who chooses the Rider–Waite–Smith deck. */
export const minorClassic = (s: Suit, r: number, small = false) => file("rws", s, r, small);

/** The ready decks whose 56 minor cards are files of the site, `/files/decks/<slug>/` (small) and `/files/decks/<slug>/hd/` (N98, 28/12/2026). */
export const FULL_DECKS = ["venus", "rws", "marseille", "sola-busca", "noir-deco", "celeste", "angels", "rose-baroque", "atelier-sketch", "liberty", "porcelain", "editorial"];
/** «Minors only from the Venus deck» (feature `minorsVenus`, off since 28/12/2026, when every deck got its own 56): on, the 56 minor cards are ours whatever deck is chosen. Set by lib/settings (server) and by the OracleProvider (browser). */
let onlyVenus = false;
export const setMinorsVenus = (v: boolean) => { onlyVenus = v; };
/** Has this ready deck its own 56 minor cards to show? */
export const hasMinors = (slug: string) => slug === "venus" || (!onlyVenus && FULL_DECKS.includes(slug));
/** The picture of a minor card in the chosen deck: the one put in the dashboard, else the deck's own, else ours (`fallback` = ours after the changes of the dashboard). */
export function deckMinor(deck: { slug: string; cards?: Record<string, string> | null } | null | undefined, s: Suit, r: number, fallback?: string | null, small = true): string {
  const put = onlyVenus && deck?.slug !== "venus" ? undefined : deck?.cards?.[String(23 + SUITS.indexOf(s) * 14 + r - 1)];
  if (put) return small && put.startsWith("/files/decks/") ? put.replace("/hd/", "/") : put;
  return deck && deck.slug !== "venus" && hasMinors(deck.slug) ? file(deck.slug, s, r, small) : fallback || minorImage(s, r, small);
}

/** Golden Dawn decans: cards 2–10 each hold ten degrees of a sign, with a ruling planet. */
type Planet = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn";
const START: Record<Suit, [Sign, Sign, Sign]> = { wands: ["aries", "leo", "sagittarius"], cups: ["cancer", "scorpio", "pisces"], swords: ["libra", "aquarius", "gemini"], pentacles: ["capricorn", "taurus", "virgo"] };
const RULER: Record<Suit, Planet[]> = {
  wands: ["Mars", "Sun", "Venus", "Saturn", "Jupiter", "Mars", "Mercury", "Moon", "Saturn"],
  cups: ["Venus", "Mercury", "Moon", "Mars", "Sun", "Venus", "Saturn", "Jupiter", "Mars"],
  swords: ["Moon", "Saturn", "Jupiter", "Venus", "Mercury", "Moon", "Jupiter", "Mars", "Sun"],
  pentacles: ["Jupiter", "Mars", "Sun", "Mercury", "Moon", "Saturn", "Sun", "Venus", "Mercury"],
};
/** First day of every sign (month, day), as a rule of thumb: the Sun moves about one degree a day. */
const FIRST: Record<Sign, [number, number]> = { aries: [3, 21], taurus: [4, 20], gemini: [5, 21], cancer: [6, 21], leo: [7, 23], virgo: [8, 23], libra: [9, 23], scorpio: [10, 23], sagittarius: [11, 22], capricorn: [12, 22], aquarius: [1, 20], pisces: [2, 19] };
export function minorSky(s: Suit, r: number): { sign: Sign; planet: Planet; from: number; days: [Date, Date] } | null {
  if (r < 2 || r > 10) return null;
  const i = r - 2, d = i % 3;
  const sign = START[s][Math.floor(i / 3)]!;
  const [m, day] = FIRST[sign];
  const at = (n: number) => new Date(Date.UTC(2025, m - 1, day + n, 12));
  return { sign, planet: RULER[s][i]!, from: d * 10, days: [at(d * 10), at(d * 10 + 9)] };
}

export type MinorText = { keywords: string[]; meaning: string; style: string; shadow: string };
export type MinorPatch = Partial<{ image: string; name: Partial<T3>; keywords: Partial<Record<Lang, string[]>>; meaning: Partial<T3>; style: Partial<T3>; shadow: Partial<T3> }>;
