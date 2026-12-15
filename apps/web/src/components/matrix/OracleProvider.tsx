"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { withDeck, type Deck } from "@/lib/decks";
import { meaningIn, NUMBERS } from "@/lib/numbers";
import type { OracleData } from "@/lib/oracle";
import { ARCANA, arcanumIn } from "@/lib/tarot";

type Ctx = OracleData & { deck: Deck | undefined; setDeck: (slug: string) => void };
const C = createContext<Ctx>({ arcana: ARCANA, numbers: NUMBERS, decks: [], deck: undefined, setDeck: () => {} });
const KEY = "hov-deck";

/** Hands the edited deck, number meanings and the visitor's chosen tarot deck to the Oracle pages. */
export function OracleProvider({ value, children }: { value: OracleData; children: React.ReactNode }) {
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
  const ctx = useMemo(() => ({ ...value, arcana: withDeck(value.arcana, deck), deck, setDeck }), [value, deck, setDeck]);
  return <C.Provider value={ctx}>{children}</C.Provider>;
}

export function useOracle() {
  const o = useContext(C);
  return { ...o, arcanum: (n: number) => arcanumIn(o.arcana, n), meaning: (n: number) => meaningIn(o.numbers, n) };
}
