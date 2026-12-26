"use client";
/**
 * N91 (26/12): the readings of the cards made on the site, kept in the account (Account › My tarot readings, HOV APP twin). Kept: the cards, the question and the choices, never the
 * composed text: it is written again from the same cards, in the language of the page. The paid readings stay in `app_deep_readings`; here are their numbers, so they come back inside the reading.
 */
import { useCallback, useMemo } from "react";
import type { Drawn, Extra, Reading } from "@/components/tarot-room/kit";
import type { Room, Topic } from "./spreads";
import { useItems } from "./my-items";
import { supabaseBrowser } from "./supabase/client";
import type { Lang } from "./tarot";
import type { Way } from "./tarot-rooms";

export type DeepKind = "deep" | "deeper" | "talk";
/** A paid text of this reading. `body` of a talk: «## question», then the answer, one after the other. */
export type DeepOut = { id?: string; title: string; body: string };
export type DeepOuts = Partial<Record<DeepKind, DeepOut>>;
export type TarotLog = { room: Room; spread: string; name: string; topic: Topic; size: 22 | 78; rev: boolean; deck?: string; q?: string; drawn: Drawn[]; way?: Way; me?: number; names?: [string, string]; own?: boolean; asks?: string[]; extra?: Extra[]; deep?: Partial<Record<DeepKind, string>>; fav?: boolean; note?: string };

/** The list, and whether readings keep themselves (on until she turns it off). */
export function useTarotLog() {
  const list = useItems<TarotLog>("tarot"), pref = useItems<{ off?: boolean }>("tarotset"), auto = !pref.items?.some((x) => x.ref === "auto" && x.data.off), { put } = pref;
  const setAuto = useCallback((on: boolean) => put("auto", { off: !on }), [put]);
  return useMemo(() => ({ ...list, auto, ready: !!list.items && !!pref.items, setAuto }), [list, auto, pref.items, setAuto]);
}

/** The whole text of a kept reading, composed anew. Null when its spread is no longer in the rooms. */
export async function readAgain(x: TarotLog, lang: Lang): Promise<Reading | null> {
  const r = await fetch("/api/tarot-read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: x.room, spread: x.spread, topic: x.topic, deck: x.deck, lang, q: x.q ?? "", cards: x.drawn, way: x.way, me: x.me, names: x.names, asks: x.asks ?? [], extra: x.extra ?? [] }) });
  return r.ok ? ((await r.json()) as Reading) : null;
}

/** The paid texts of a reading, by their numbers. The ones thrown away are simply missing. */
export async function deepOuts(ids: TarotLog["deep"]): Promise<DeepOuts> {
  const want = Object.entries(ids ?? {}) as [DeepKind, string][]; if (!want.length) return {};
  const { data } = await supabaseBrowser().from("app_deep_readings").select("id, title, body").in("id", want.map(([, id]) => id));
  const rows = (data ?? []) as { id: string; title: string; body: string }[], out: DeepOuts = {};
  for (const [k, id] of want) { const r = rows.find((x) => x.id === id); if (r) out[k] = { id, title: r.title, body: r.body }; }
  return out;
}
/** «## question \n\n answer …» in pairs. */
export const talkPairs = (body: string) => body.split(/\n*^## /m).filter((x) => x.trim()).map((x) => { const i = x.indexOf("\n"); return { q: (i < 0 ? x : x.slice(0, i)).trim(), a: i < 0 ? "" : x.slice(i).trim() }; });
