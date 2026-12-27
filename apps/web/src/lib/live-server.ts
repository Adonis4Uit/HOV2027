import "server-only";
import type { LiveDeck } from "@/components/live/LiveTable";
import { deckRatio, isClassic, isFull, isPrinted } from "./decks";
import { getOracle } from "./oracle";
import { getSettings } from "./settings";
import { STAFF_COLS, type StaffCard } from "./staff";
import { createPublicClient } from "./supabase/public";
import { pickLang } from "./tarot";
import { openSpreads } from "./tarot-rooms";

/** Decks and spreads of the live table: the ones of the classic reading room, up to ten cards. */
export async function liveKit(locale: string) {
  const [{ decks }, { tarotRooms, live: cfg }] = await Promise.all([getOracle(), getSettings()]), L = pickLang(locale);
  return {
    cfg,
    spreads: openSpreads(tarotRooms, "classic").filter((s) => !s.grow && !s.minors && !s.duo && s.pos.length <= 10),
    decks: decks.map((d): LiveDeck => ({ slug: d.slug, name: d.name[L] ?? d.slug, back: d.back ?? null, ratio: deckRatio(d), contain: isClassic(d) || isPrinted(d), full: isFull(d) })),
  };
}
/** The people of the team who show themselves on the site. */
export async function staffCards(): Promise<StaffCard[]> {
  const { data } = await createPublicClient().from("staff_cards" as never).select(STAFF_COLS).eq("shown", true).order("sort");
  return ((data ?? []) as unknown as StaffCard[]).map((c) => ({ ...c, photo: c.photo || null }));
}
