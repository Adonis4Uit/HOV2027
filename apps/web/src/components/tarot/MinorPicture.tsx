"use client";
import { useOracle } from "@/components/matrix/OracleProvider";
import { deckRatio, isClassic } from "@/lib/decks";
import { deckMinor, SUITS, type Suit } from "@/lib/minor";
import { CardOpen } from "./CardSigns";
import { CardZoom } from "./CardZoom";

/** The large picture of a minor card, in the deck the visitor is using (its own minor cards when the deck has all 78). */
export function MinorPicture({ suit, rank, name, image }: { suit: Suit; rank: number; name: string; /** Our own card, after the changes of the dashboard. */ image: string }) {
  const { deck } = useOracle();
  return (
    <div className="relative mx-auto w-52 overflow-hidden rounded-xl bg-[#F3EEE6] shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] ring-1 ring-[#C6A15B]/40 md:w-full" style={{ aspectRatio: isClassic(deck) ? deckRatio(deck) : 2 / 3 }}>
      <CardZoom key={deck?.slug} src={deckMinor(deck, suit, rank, image, false)} name={name} />
      <CardOpen n={22 + SUITS.indexOf(suit) * 14 + rank} name={name} />
    </div>
  );
}
