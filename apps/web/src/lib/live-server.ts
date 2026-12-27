import "server-only";
import type { LiveDeck } from "@/components/live/LiveTable";
import { deckRatio, isClassic, isFull, isPrinted } from "./decks";
import { getOracle } from "./oracle";
import type { LiveCfg } from "./live-cfg";
import { type PayRule, pointsCost } from "./pay-rule";
import { getSettings } from "./settings";
import { STAFF_COLS, type StaffCard } from "./staff";
import { createPublicClient } from "./supabase/public";
import { pickLang } from "./tarot";
import { openSpreads } from "./tarot-rooms";

/** Decks and spreads of the live table: the ones of the classic reading room, up to ten cards. */
export async function liveKit(locale: string) {
  const [{ decks }, { tarotRooms, live: cfg, payment }] = await Promise.all([getOracle(), getSettings()]), L = pickLang(locale);
  return {
    cfg,
    payment,
    spreads: openSpreads(tarotRooms, "classic").filter((s) => !s.grow && !s.minors && !s.duo && s.pos.length <= 10),
    decks: decks.map((d): LiveDeck => ({ slug: d.slug, name: d.name[L] ?? d.slug, back: d.back ?? null, ratio: deckRatio(d), contain: isClassic(d) || isPrinted(d), full: isFull(d) })),
  };
}
/** The people of the team who show themselves on the site. */
export async function staffCards(): Promise<StaffCard[]> {
  const { data } = await createPublicClient().from("staff_cards" as never).select(STAFF_COLS).eq("shown", true).order("sort");
  return ((data ?? []) as unknown as StaffCard[]).map((c) => ({ ...c, photo: c.photo || null }));
}
/** What a table costs today (the same sums as the function live_price). */
export type LivePrice = { free: boolean; pln: number; eur: number; points: number; pair: { pln: number; eur: number; points: number } };
export function livePriceOf(s: { live: LiveCfg; pay: PayRule; fx: { eur_pln: number } }): LivePrice {
  const p = s.live.price, eur = (pln: number, fix = 0) => fix || Math.max(1, Math.ceil(pln / (s.fx.eur_pln || 4.3))), duo = p.pairPln || p.pln;
  if (!p.on || p.pln <= 0) return { free: true, pln: 0, eur: 0, points: 0, pair: { pln: 0, eur: 0, points: 0 } };
  return { free: false, pln: p.pln, eur: eur(p.pln, p.eur), points: pointsCost(s.pay, "live", p.pln), pair: { pln: duo, eur: p.pairPln ? eur(duo) : eur(p.pln, p.eur), points: pointsCost(s.pay, "live", duo, "livePair") } };
}
