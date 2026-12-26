"use client";
import { supabaseBrowser } from "@/lib/supabase/client";

export type HitKind = "out" | "saved" | "piece" | "report";
/** E11: one more for each of these cards in the ranking of the dashboard. Only a number per day and card: nothing about the person, nothing kept in the browser. */
export function cardHits(kind: HitKind, room: "classic" | "couture" | "day", cards: number[]) {
  if (!cards.length || cards.length > 14) return;
  try { void supabaseBrowser().rpc("card_hits", { p_kind: kind, p_room: room, p_cards: cards }).then(() => undefined, () => undefined); } catch { /* never break the page for a counter */ }
}
