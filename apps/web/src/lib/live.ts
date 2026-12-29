"use client";
/**
 * The live table (N90, 26/12/2026): a client and the person who reads her cards, or two people with one spread (F24), see the same cards on two devices.
 * What stays is in the database (functions live_*, the cards are drawn there); what passes (the hand that shuffles, «she is writing», the call) goes through a
 * Realtime channel whose name only the seats know. If the channel does not open, the table asks the database again every three seconds.
 */
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LivePhrasesCfg } from "./live-phrases";
import type { Spread } from "./spreads";
import type { StaffCard } from "./staff";
import { supabaseBrowser } from "./supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase/config";
import type { Lang } from "./tarot";

export type Side = "host" | "guest" | "reader";
export type LiveCard = { p: number; c: number; r: boolean; by: Side; up: boolean };
export type LiveLine = { id: number; side: Side; card: number | null; body: string; at: string; edited: boolean; /** Who read, when the line is hers. */ by?: string | null; /** Which question of this table (0 = the first). */ round?: number; /** What the person who asks says of it: clear, or tell me more. */ mark?: "yes" | "more" | null; /** Translations already made. */ tr?: Partial<Record<Lang, string>> | null };
/** Only when a table is asked for: the name of who sits down, who is asked for by name, two people with the same reader. */
export type NewTable = { name?: string; wish?: string; pair?: boolean };
export type LiveState = { n: number; spread?: string; deck?: string; pool: "22" | "78" | "56"; topic?: string; q?: string; rev: boolean; names?: { host?: string; guest?: string }; cards: LiveCard[]; ready?: boolean; /** Whose hands shuffle and draw. */ hands?: "host" | "reader"; /** Planned minutes. */ mins?: number; /** Cards beyond the spread, places from 50. */ extra?: LiveExtra[]; /** The questions already answered at this table. */ past?: LivePast[] };
export type LiveExtra = { p: number; of?: number; why?: string };
export type LivePast = { n: number; spread?: string; deck?: string; topic?: string; q?: string; cards: LiveCard[]; extra?: LiveExtra[] };
export type LiveView = { id: string; code: string; kind: "reader" | "two"; status: "pay" | "wait" | "open" | "done" | "closed"; /** What is to be paid for this table (null for whoever reads for free). */ pay?: { id: string; n: number; status: "pending" | "paid"; pln: number; eur: number; points: number; method: string | null; test: boolean } | null; /** Two people with the same reader (switch «liveDuo»). */ pair?: boolean; /** Whoever reads is away until then. */ back?: string | null; room: string; side: Side; lang: Lang; state: LiveState; at: string | null; created: string; closed: string | null; reading: string | null; guest_in: boolean; reader: Pick<StaffCard, "name" | "photo" | "titles" | "bio" | "slug"> | null; lines: LiveLine[]; key: string; /** The person who reads opened this table herself, to try it. */ own?: boolean; opened?: string | null; /** Private notes, only in the reader's seat. */ note?: string | null; /** The picture of the client, only in the reader's seat. */ face?: string | null; now?: string };
export type LiveRow = { code: string; kind: "reader" | "two"; status: LiveView["status"] | "ask"; /** Whether it is paid. */ pay?: "pending" | "paid" | "cancelled" | "refunded" | null; /** Who was asked for by name (only in the panel). */ wish?: string | null; at: string | null; opened?: string | null; by?: string | null; note?: boolean | null; created: string; closed: string | null; reading: string | null; lang: Lang; q: string | null; cards: number; who: string | null; client: string | null; mine: boolean; test: boolean };
export type LiveMsg = { k: "sync" | "here" } | { /** `p`: the card the words are about. */ k: "typing"; p?: number } | { /** What the client is looking at. */ k: "eye"; p: number } | { k: "cam"; on: boolean } | { k: "hand"; x: number; y: number } | { k: "step"; s: string } | { k: "card"; p: number } | { k: "voice"; on: boolean; echo?: boolean } | { k: "rtc"; d: unknown } | { /** H3: words said aloud; `i` −1 = no more. */ k: "sub"; i: number; t: string; end: boolean; l: Lang };

const KEY = (code: string) => `hov.live.${code}`;
export const kept = (code: string) => { try { return localStorage.getItem(KEY(code)); } catch { return null; } };
const keep = (code: string, key: string) => { try { localStorage.setItem(KEY(code), key); } catch { /* private window */ } };
const rpc = async <T,>(name: string, args: object): Promise<{ data: T | null; error: string | null }> => { const { data, error } = await supabaseBrowser().rpc(name as never, args as never); return { data: (data as T | null) ?? null, error: error?.message ?? null }; };

export async function liveNew(kind: "reader" | "two", state: Partial<LiveState> & NewTable, lang: Lang, o: { for?: string; at?: string } = {}): Promise<LiveView | null> {
  const { data } = await rpc<LiveView>("live_new", { p_kind: kind, p_state: state, p_lang: lang, ...(o.for ? { p_for: o.for } : {}), ...(o.at ? { p_at: o.at } : {}) });
  if (data) keep(data.code, data.key);
  return data;
}
/** Ask for a day and an hour; the reason when it cannot be done. */
export async function liveAsk(state: Partial<LiveState> & NewTable, lang: Lang, at: string): Promise<string | null> { const { error } = await rpc("live_new", { p_kind: "reader", p_state: { ...state, ask: true }, p_lang: lang, p_at: at }); return error ? (["when", "already", "off", "auth_required"].find((x) => error.includes(x)) ?? "bad") : null; }
export async function livePlan(code: string, act: "yes" | "no" | "cancel", at?: string, note?: string): Promise<string | null> { const { error } = await rpc("live_plan", { p_code: code, p_do: act, p_at: at ?? null, p_note: note ?? null }); return error; }
/** The client says how she pays; the money itself arrives later. */
export async function livePay(code: string, method: string, currency: string): Promise<string | null> { const { error } = await rpc("live_pay", { p_code: code, p_method: method, p_currency: currency, p_consent: true }); return error; }
/** The team: the reading is offered, the money arrived, the money was given back. */
export async function liveOrder(id: string, act: "gift" | "paid" | "refund"): Promise<string | null> { const { error } = await rpc("live_order_do", { p_id: id, p_do: act }); return error; }
/** The hours still free, with who can be there (ids). */
export const liveSlots = async (days: number, reader?: string) => (await rpc<{ at: string; r: string[] }[]>("live_slots", { p_days: days, ...(reader ? { p_reader: reader } : {}) })).data;
export const liveMine = async (desk = false) => (await rpc<LiveRow[]>("live_mine", { p_desk: desk })).data ?? [];

/** One line in another language: made once by the function «hov-ask» and kept beside the line. */
export async function liveTranslate(v: Pick<LiveView, "id" | "key">, line: number, lang: Lang): Promise<string | null> {
  try {
    const { data } = await supabaseBrowser().auth.getSession(), tok = data.session?.access_token; if (!tok) return null;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ask`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}` }, body: JSON.stringify({ op: "line", table: v.id, key: v.key, line, lang }), signal: AbortSignal.timeout(60_000) });
    const j = (await r.json()) as { ok?: boolean; text?: string }; return j.ok && j.text ? j.text : null;
  } catch { return null; }
}

/** Parts of a reading that are not a card: the cards together, the final answer. They live in the same column as the place of the card. */
export const TOGETHER = 100, FINAL = 101;

/** What only the person who reads has at the table. */
export type LiveTools = { spreads: { id: string; room: "classic" | "couture"; name: string; n: number; duo: boolean }[]; cards: string[]; /** The help of the AI is on. */ ai: boolean; phrases: LivePhrasesCfg; /** Her own ready phrases (admin_prefs). */ mine?: unknown };

/** `as`: the seat is asked for by the page, never guessed from the browser: «reader» only in the panel, «client» everywhere else. */
export function useLive(code: string, name?: string, on = true, as: "reader" | "client" = "client") {
  const [v, setV] = useState<LiveView | null>(null), [gone, setGone] = useState<"" | "none" | "full" | "net" | "desk">(""), [linked, setLinked] = useState(false), [seen, setSeen] = useState(0), [typing, setTyping] = useState(0), [step, setStep] = useState(""), [spot, setSpot] = useState<number | null>(null), [eye, setEye] = useState<number | null>(null), [pen, setPen] = useState<number | null>(null);
  const at = useRef<LiveView | null>(null), ch = useRef<RealtimeChannel | null>(null), ear = useRef<((m: LiveMsg) => void) | null>(null), hand = useRef<((x: number, y: number) => void) | null>(null), subs = useRef<((m: LiveMsg) => void) | null>(null);
  const put = useCallback((x: LiveView) => { const n = { ...x, key: at.current?.key ?? x.key }; at.current = n; setV(n); }, []);
  const join = useCallback(async () => {
    const ask = { p_code: code, p_name: name ?? null, p_key: as === "reader" ? null : kept(code) }; let { data, error } = await rpc<LiveView & { full?: boolean; desk?: boolean }>("live_join", { ...ask, p_as: as });
    // Before the database step of 26/12 the function does not know «p_as».
    if (error && /live_join|p_as/.test(error)) ({ data, error } = await rpc<LiveView & { full?: boolean; desk?: boolean }>("live_join", ask));
    if (error) { setGone("net"); return; } if (!data) { setGone("none"); return; } if (data.full) { setGone(data.desk ? "desk" : "full"); return; }
    if (as === "client") keep(code, data.key); setGone(""); put(data);
  }, [code, name, put, as]);
  const send = useCallback((m: LiveMsg) => { void ch.current?.send({ type: "broadcast", event: "m", payload: m }); }, []);
  const pull = useCallback(async () => { const x = at.current; if (!x) return; const { data } = await rpc<LiveView>("live_get", { p_id: x.id, p_key: x.key }); if (data) { if (data.state.cards.length !== x.state.cards.length || data.lines.length !== x.lines.length || data.guest_in !== x.guest_in || data.status !== x.status || (data.state.past?.length ?? 0) !== (x.state.past?.length ?? 0) || data.state.cards.filter((c) => c.up).length !== x.state.cards.filter((c) => c.up).length) setSeen(Date.now()); put(data); } }, [put]);
  const act = useCallback(async (a: "set" | "pick" | "turn" | "line" | "edit" | "end" | "hands" | "mins" | "more" | "round" | "mark" | "note" | "shut", p: object = {}): Promise<string | null> => {
    const x = at.current; if (!x) return "missing"; const { data, error } = await rpc<LiveView>("live_do", { p_id: x.id, p_key: x.key, p_act: a, p });
    if (data) { put(data); send({ k: "sync" }); } return error;
  }, [put, send]);
  useEffect(() => { if (on) void join(); }, [join, on]);
  // A new question: the steps of the other hand start again.
  const turn = v?.state.past?.length ?? 0; useEffect(() => { setStep(""); setSpot(null); setEye(null); }, [turn]);
  // A reading handed over stays on the table until somebody closes it.
  const room = v?.room, over = v?.status === "closed" || (v?.status === "done" && v.kind === "two");
  useEffect(() => {
    if (!room) return; const sb = supabaseBrowser(), c = sb.channel(`live-${room}`, { config: { broadcast: { self: false } } }); ch.current = c;
    c.on("broadcast", { event: "m" }, ({ payload }) => {
      const m = payload as LiveMsg; setSeen(Date.now());
      if (m.k === "sync") { setTyping(0); void pull(); } else if (m.k === "typing") { setTyping(Date.now()); setPen(m.p ?? null); } else if (m.k === "eye") setEye(m.p); else if (m.k === "hand") hand.current?.(m.x, m.y); else if (m.k === "step") setStep(m.s); else if (m.k === "card") setSpot(m.p); else if (m.k === "sub") subs.current?.(m); else if (m.k !== "here") ear.current?.(m);
    }).subscribe((s) => { const on = s === "SUBSCRIBED"; setLinked(on); if (on) { send({ k: "sync" }); void pull(); } });
    return () => { ch.current = null; setLinked(false); void sb.removeChannel(c); };
  }, [room, pull, send]);
  useEffect(() => {
    if (!room || over) return; const id = window.setInterval(() => { if (document.visibilityState === "visible") { send({ k: "here" }); void pull(); } }, linked ? 9000 : 3000), back = () => { if (document.visibilityState === "visible") void pull(); };
    document.addEventListener("visibilitychange", back); return () => { clearInterval(id); document.removeEventListener("visibilitychange", back); };
  }, [room, over, linked, pull, send]);
  // «Here» and «writing» fade by themselves.
  const [now, setNow] = useState(0); useEffect(() => { if (!room) return; const id = window.setInterval(() => setNow(Date.now()), 2000); return () => clearInterval(id); }, [room]);
  return { v, pull, gone, join, act, send, hand, ear, subs, step, spot, eye, /** The card the other person is writing about. */ pen, here: seen > 0 && now - seen < 22_000, writing: typing > 0 && now - typing < 5000 };
}

/** The spread for two people (F24): three cards each, one row before every one of them, and one card in the middle for both. Mine are always the near ones. */
export function twoSpread(side: Side, w: { feel: string; bring: string; need: string; both: string; hint: string }, names: { host: string; guest: string }): Spread {
  const all = (x: string) => ({ pl: x, en: x, it: x }), rows = [w.feel, w.bring, w.need], y = (s: Side) => (s === (side === "guest" ? "guest" : "host") ? 2.3 : 0);
  return { id: "two", room: "classic", group: "love", level: 2, name: all(w.both), when: all(w.hint), pos: [
    ...(["host", "guest"] as const).flatMap((s) => rows.map((r, i) => ({ x: i, y: y(s), name: all(r), hint: all(names[s]) }))),
    { x: 1, y: 1.15, name: all(w.both), hint: all(w.hint) },
  ] };
}
