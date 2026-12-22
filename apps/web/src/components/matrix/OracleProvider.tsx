"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { isReadyCard, withDeck, type Deck } from "@/lib/decks";
import { applyNumberPatches, meaningIn, NUMBERS } from "@/lib/numbers";
import type { OracleData, OraclePatches } from "@/lib/oracle";
import { applyArcanaPatches, ARCANA, arcanumIn } from "@/lib/tarot";

type Ctx = OracleData & { deck: Deck | undefined; setDeck: (slug: string) => void };
const C = createContext<Ctx>({ arcana: ARCANA, numbers: NUMBERS, decks: [], deck: undefined, setDeck: () => {} });
const KEY = "hov-deck";

/** Hands the edited deck, number meanings and the visitor's chosen tarot deck to the Oracle pages. */
export function OracleProvider({ patches, decks, children }: { patches: OraclePatches; decks: Deck[]; children: React.ReactNode }) {
  const value = useMemo<OracleData>(() => ({ arcana: applyArcanaPatches(patches.tarot), numbers: applyNumberPatches(patches.nums), decks }), [patches, decks]);
  const [slug, setSlug] = useState<string | null>(null);
  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      if (s && value.decks.some((d) => d.slug === s)) setSlug(s);
    } catch {}
  }, [value.decks]);
  const setDeck = useCallback((s: string) => {
    setSlug(s);
    try {
      localStorage.setItem(KEY, s);
    } catch {}
  }, []);
  const deck = value.decks.find((d) => d.slug === slug) ?? value.decks[0];
  // The 22 cards of a deck chosen by the visitor are fetched in advance (our own ready files only), so that the card of the
  // day, the preview and the whole deck are there at once, wherever the page is.
  useEffect(() => {
    if (!slug || !deck) return;
    const list = withDeck(value.arcana, deck).map((a) => a.image).filter(isReadyCard);
    let stop = false;
    const id = window.setTimeout(async () => {
      for (let i = 0; i < list.length && !stop; i += 4) await Promise.all(list.slice(i, i + 4).map((u) => new Promise<void>((r) => { const im = new window.Image(); im.onload = im.onerror = () => r(); im.src = u; })));
    }, 150);
    return () => { stop = true; window.clearTimeout(id); };
  }, [slug, deck, value.arcana]);
  const ctx = useMemo(() => ({ ...value, arcana: withDeck(value.arcana, deck), deck, setDeck }), [value, deck, setDeck]);
  return <C.Provider value={ctx}>{children}</C.Provider>;
}

export function useOracle() {
  const o = useContext(C);
  return { ...o, arcanum: (n: number) => arcanumIn(o.arcana, n), meaning: (n: number) => meaningIn(o.numbers, n) };
}
