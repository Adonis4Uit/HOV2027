"use client";
/** Admin › The live table (N102): readings bought together, letters written by hand, who is on the waiting list. Nothing is shown before the database step. */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { formatMoney } from "@/components/bag/BagProvider";
import { cn } from "@/lib/cn";
import { call, type Letter, type Pack, type Wait } from "@/lib/live-extra";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, Card, inputClass } from "./ui";

type Who = { who: { full_name: string | null; email: string | null } | null };
const T = {
  packs: l("Czytania kupione razem", "Readings bought together", "Letture comprate insieme"), used: l("wykorzystane", "used", "usate"), till: l("ważne do", "valid until", "valide fino al"), none: l("Jeszcze nic.", "Nothing yet.", "Ancora niente."), paid: l("Pieniądze wpłynęły", "The money arrived", "I soldi sono arrivati"), cancel: l("Anuluj", "Cancel", "Annulla"), back: l("Zwrócone", "Given back", "Restituite"), sure: l("Na pewno?", "Sure?", "Sicuro?"),
  letters: l("Listy pisane ręcznie", "Letters written by hand", "Lettere scritte a mano"), writing: l("Zaczynam pisać", "I start writing", "Inizio a scriverla"), sent: l("Wysłany", "Sent", "Spedita"), track: l("Numer przesyłki (jeśli jest)", "Tracking number (if any)", "Numero di spedizione (se c'è)"), read: l("Otwórz czytanie", "Open the reading", "Apri la lettura"), print: l("Kopiuj adres", "Copy the address", "Copia l'indirizzo"), copied: l("Skopiowany", "Copied", "Copiato"),
  waits: l("Lista oczekujących", "Waiting list", "Lista d'attesa"), waitsT: l("Gdy ktoś odwoła albo przeniesie termin, pierwszych pięć pasujących osób dostaje powiadomienie samo z siebie.", "When somebody cancels or moves a meeting, the first five people it suits are told by themselves.", "Quando qualcuno disdice o sposta un appuntamento, le prime cinque persone a cui va bene vengono avvisate da sole."), any: l("dowolny dzień", "any day", "qualsiasi giorno"),
  part: { any: l("o każdej porze", "any time", "a qualsiasi ora"), morning: l("rano", "in the morning", "di mattina"), afternoon: l("po południu", "in the afternoon", "di pomeriggio"), evening: l("wieczorem", "in the evening", "di sera") }, test: l("test", "test", "prova"), ok: l("Zapisane", "Saved", "Fatto"), bad: l("Nie udało się", "It did not work", "Non è riuscito"),
  st: { pending: l("czeka na pieniądze", "waiting for the money", "aspetta i soldi"), paid: l("opłacone", "paid", "pagata"), writing: l("w pisaniu", "being written", "in scrittura"), sent: l("wysłane", "sent", "spedita"), refunded: l("zwrócone", "given back", "restituite"), cancelled: l("anulowane", "cancelled", "annullate") } as Record<string, ReturnType<typeof l>>,
};
const WHO = (t: string) => `*, who:profiles!${t}_user_id_fkey(full_name, email)`;
export function LivePlus() {
  const L = useL(), loc = useLocale(), toast = useToast(), [packs, setPacks] = useState<(Pack & Who)[] | null>(null), [letters, setLetters] = useState<(Letter & Who)[] | null>(null), [waits, setWaits] = useState<(Wait & Who)[] | null>(null), [sure, setSure] = useState(""), [no, setNo] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const db = supabaseBrowser(), [a, b, c] = await Promise.all([db.from("live_packs" as never).select(WHO("live_packs")).in("status", ["pending", "paid"]).order("created_at", { ascending: false }).limit(40), db.from("hand_letters" as never).select(WHO("hand_letters")).neq("status", "cancelled").order("created_at", { ascending: false }).limit(40), db.from("live_waits" as never).select(WHO("live_waits")).order("created_at").limit(60)]);
    setPacks(a.error ? null : (a.data as never)); setLetters(b.error ? null : (b.data as never)); setWaits(c.error ? null : (c.data as never));
  }, []);
  useEffect(() => { void load(); }, [load]);
  const act = async (f: string, id: string, a: string, x: object = {}) => { const { error } = await call(f, { p_id: id, p_do: a, ...x }); toast(error ? T.bad[L] : T.ok[L], error ? "error" : undefined); setSure(""); void load(); };
  const day = (x: string) => new Date(x).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" }), name = (x: Who) => x.who?.full_name || x.who?.email || "…", row = "flex flex-wrap items-center gap-x-6 gap-y-3 py-4", list = "mt-3 divide-y divide-black/10 dark:divide-white/12";
  if (!packs && !letters && !waits) return null;
  return (
    <>
      {packs && <Card><h2 className="font-display text-2xl">{T.packs[L]}</h2>{packs.length ? <ul className={list}>{packs.map((r) => <li key={r.id} className={row}><div className="min-w-0 flex-1 basis-64"><p className="text-[17px]">PACK-{r.number} · {name(r)}{r.is_test && ` (${T.test[L]})`}</p><p className={soft}>{formatMoney(Number(r.price), r.currency, loc)} · {T.st[r.status]![L]} · {r.used}/{r.n} {T.used[L]}{r.expires_at && ` · ${T.till[L]} ${day(r.expires_at)}`}</p></div><div className="flex flex-wrap gap-2">{r.status === "pending" ? <><button type="button" onClick={() => void act("live_pack_do", r.id, "paid")} className={btnGhost}>{T.paid[L]}</button><button type="button" onClick={() => void act("live_pack_do", r.id, "cancel")} className={btnGhost}>{T.cancel[L]}</button></> : <button type="button" onClick={() => (sure === r.id ? void act("live_pack_do", r.id, "refund") : setSure(r.id))} className={btnGhost}>{(sure === r.id ? T.sure : T.back)[L]}</button>}</div></li>)}</ul> : <p className={cn("mt-3", soft)}>{T.none[L]}</p>}</Card>}
      {!!letters?.length && <Card><h2 className="font-display text-2xl">{T.letters[L]}</h2><ul className={list}>{letters.map((r) => { const ad = ["name", "street", "zip", "city", "country"].map((k) => r.address[k]).filter(Boolean); return <li key={r.id} className={row}><div className="min-w-0 flex-1 basis-72"><p className="text-[17px]">LIST-{r.number} · {name(r)}{r.is_test && ` (${T.test[L]})`}</p><p className={soft}>{T.st[r.status]![L]} · {day(r.created_at)} · {r.lang.toUpperCase()} · {ad.join(", ")}</p>{r.note && <p className="mt-1 text-[16px] italic">«{r.note}»</p>}</div>
        <div className="flex flex-wrap items-center gap-2">{r.reading_id && <a href={`/${loc}/readings/view/${r.reading_id}`} target="_blank" rel="noreferrer" className={btnGhost}>{T.read[L]}</a>}<button type="button" onClick={() => void navigator.clipboard.writeText(ad.join("\n")).then(() => toast(T.copied[L]))} className={btnGhost}>{T.print[L]}</button>{r.status === "pending" && <button type="button" onClick={() => void act("hand_letter_do", r.id, "paid")} className={btnGhost}>{T.paid[L]}</button>}{r.status === "paid" && <button type="button" onClick={() => void act("hand_letter_do", r.id, "writing")} className={btnGhost}>{T.writing[L]}</button>}{r.status === "writing" && <><input value={no[r.id] ?? ""} onChange={(e) => setNo({ ...no, [r.id]: e.target.value })} placeholder={T.track[L]} aria-label={T.track[L]} className={cn(inputClass, "w-60")} /><button type="button" onClick={() => void act("hand_letter_do", r.id, "sent", { p_tracking: no[r.id] ?? "" })} className={btnGhost}>{T.sent[L]}</button></>}</div></li>; })}</ul></Card>}
      {waits && <Card><h2 className="font-display text-2xl">{T.waits[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{T.waitsT[L]}</p>{waits.length ? <ul className={list}>{waits.map((r) => <li key={r.id} className="py-3.5 text-[16.5px]">{name(r)}<span className={cn("block", soft)}>{r.days.length ? r.days.map((i) => new Date(Date.UTC(2026, 10, 1 + i)).toLocaleDateString(loc, { weekday: "long", timeZone: "UTC" })).join(", ") : T.any[L]}, {T.part[r.part][L]}</span></li>)}</ul> : <p className={cn("mt-3", soft)}>{T.none[L]}</p>}</Card>}
    </>
  );
}
