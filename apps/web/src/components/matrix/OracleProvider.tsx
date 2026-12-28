"use client";
import { useFeature } from "@/components/ui/SiteUi";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { isFull, isReadyCard, withDeck, type Deck } from "@/lib/decks";
import { setMinorsVenus } from "@/lib/minor";
import { applyNumberPatches, meaningIn, NUMBERS } from "@/lib/numbers";
import type { OracleData, OraclePatches } from "@/lib/oracle";
import { supabaseBrowser } from "@/lib/supabase/client";
import { applyArcanaPatches, ARCANA, arcanumIn } from "@/lib/tarot";

/**
 * Which tarot deck is seen (owner's request 23/12):
 *  - everywhere the deck of the house (the default one of the dashboard), or the one the member chose in the account
 *    (Settings › Tarot: kept in the account and on this device);
 *  - the deck picked at the top of the tarot page changes the whole tarot room: every card of that page, the list of the 22 major arcana and the page of
 *    each card (owner, 24/12); picked in a reading elsewhere it changes only that page;
 *  - the tools with all 78 cards keep the deck of the site (SiteDeck) when the picked one has only the 22 major arcana.
 * «Old system method» (feature `deckOldSystem`, off): the deck picked on a page changes the whole site, as before.
 */
type Ctx = OracleData & { deck: Deck | undefined; setDeck: (slug: string) => void; /** The deck of the whole site, and how to change it (account). */ siteDeck: Deck | undefined; setSiteDeck: (slug: string | null) => Promise<boolean>; /** The arcana without any deck on them. */ plain: OracleData["arcana"]; old: boolean };
const C = createContext<Ctx>({ arcana: ARCANA, plain: ARCANA, numbers: NUMBERS, decks: [], deck: undefined, setDeck: () => {}, siteDeck: undefined, setSiteDeck: async () => false, old: false });
const OLD = "hov-deck", OWN = "hov-deck-own";
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k: string, v: string | null) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* storage blocked */ } };

/** /tarot and the page of each card (/tarot/3) are one room: the deck picked in one holds in the other. */
const room = (p: string) => p.replace(/^(.*\/tarot)\/[^/]+\/?$/, "$1");

/** Hands the edited deck, number meanings and the visitor's chosen tarot deck to the Oracle pages. */
export function OracleProvider({ patches, decks, old = false, children }: { patches: OraclePatches; decks: Deck[]; old?: boolean; children: React.ReactNode }) {
  const path = usePathname(), { user } = useAuth(); setMinorsVenus(useFeature("minorsVenus"));
  const value = useMemo<OracleData>(() => ({ arcana: applyArcanaPatches(patches.tarot), numbers: applyNumberPatches(patches.nums), decks }), [patches, decks]);
  const [slug, setSlug] = useState<string | null>(null), [own, setOwn] = useState<string | null>(null), [here, setHere] = useState<{ slug: string; path: string } | null>(null);
  const saved = (user?.user_metadata as { tarot_deck?: string | null } | undefined)?.tarot_deck;
  useEffect(() => {
    if (old) setSlug(read(OLD));
    setOwn(saved ?? read(OWN));
    if (saved) keep(OWN, saved);
  }, [old, saved]);
  const find = useCallback((s: string | null | undefined) => value.decks.find((d) => d.slug === s), [value.decks]);
  const siteDeck = (old ? find(slug) : undefined) ?? find(own) ?? value.decks[0];
  const deck = (!old && here?.path === room(path) ? find(here.slug) : undefined) ?? siteDeck;
  const setDeck = useCallback((s: string) => { if (old) { setSlug(s); keep(OLD, s); } else setHere({ slug: s, path: room(path) }); }, [old, path]);
  // A card opened in a new tab or reloaded keeps the deck it was opened with (?deck=).
  useEffect(() => { const s = new URLSearchParams(window.location.search).get("deck"); if (s && !old && value.decks.some((d) => d.slug === s)) setHere({ slug: s, path: room(path) }); }, [path, old, value.decks]);
  const setSiteDeck = useCallback(async (s: string | null) => {
    setOwn(s); keep(OWN, s); setHere(null); if (old) { setSlug(s); keep(OLD, s); }
    if (!user) return true;
    const { error } = await supabaseBrowser().auth.updateUser({ data: { tarot_deck: s } });
    return !error;
  }, [old, user]);
  // The 22 cards of a deck chosen by the visitor are fetched in advance (our own ready files only), so that the card of the
  // day, the preview and the whole deck are there at once, wherever the page is.
  const chosen = deck && deck.slug !== value.decks[0]?.slug ? deck : null;
  useEffect(() => {
    if (!chosen) return;
    const list = withDeck(value.arcana, chosen).map((a) => a.image).filter(isReadyCard);
    let stop = false;
    const id = window.setTimeout(async () => {
      for (let i = 0; i < list.length && !stop; i += 4) await Promise.all(list.slice(i, i + 4).map((u) => new Promise<void>((r) => { const im = new window.Image(); im.onload = im.onerror = () => r(); im.src = u; })));
    }, 150);
    return () => { stop = true; window.clearTimeout(id); };
  }, [chosen, value.arcana]);
  const ctx = useMemo<Ctx>(() => ({ ...value, plain: value.arcana, arcana: withDeck(value.arcana, deck), deck, setDeck, siteDeck, setSiteDeck, old }), [value, deck, setDeck, siteDeck, setSiteDeck, old]);
  return <C.Provider value={ctx}>{children}</C.Provider>;
}

/** Around the tools with all 78 cards: they keep the deck of the site even when the page shows another one. */
export function SiteDeck({ children }: { children: React.ReactNode }) {
  const o = useContext(C);
  const ctx = useMemo<Ctx>(() => (o.deck === o.siteDeck || isFull(o.deck) ? o : { ...o, deck: o.siteDeck, arcana: withDeck(o.plain, o.siteDeck) }), [o]);
  return <C.Provider value={ctx}>{children}</C.Provider>;
}

/** Tarot Couture: always the House of Venus deck, whatever deck the visitor uses elsewhere (N63). */
export function HouseDeck({ children }: { children: React.ReactNode }) {
  const o = useContext(C);
  const ctx = useMemo<Ctx>(() => { const v = o.decks.find((d) => d.slug === "venus"); return !v || o.deck === v ? o : { ...o, deck: v, arcana: withDeck(o.plain, v) }; }, [o]);
  return <C.Provider value={ctx}><FashionNames>{children}</FashionNames></C.Provider>;
}

/** The fashion side of tarot, numbers and matrix: the classic name in brackets can be switched off there (`fashionClassicNames`); the readings always show both. */
export function FashionNames({ on = true, children }: { on?: boolean; children: React.ReactNode }) {
  const o = useContext(C), one = !useFeature("fashionClassicNames") && on;
  const ctx = useMemo<Ctx>(() => (one ? { ...o, arcana: o.arcana.map((a) => ({ ...a, full: a.title })) } : o), [o, one]);
  return <C.Provider value={ctx}>{children}</C.Provider>;
}

export function useOracle() {
  const o = useContext(C);
  return { ...o, arcanum: (n: number) => arcanumIn(o.arcana, n), meaning: (n: number) => meaningIn(o.numbers, n) };
}
