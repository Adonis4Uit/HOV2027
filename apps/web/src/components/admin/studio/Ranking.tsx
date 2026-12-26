"use client";
/* eslint-disable @next/next/no-img-element */
// E11: which cards come out, are kept, lead to a piece or to a written reading. Numbers only, nobody's name (table card_stats, function card_rank).
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import type { HitKind } from "@/lib/card-hits";
import { cardName } from "@/lib/deck-face";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Card } from "../ui";

type Row = { kind: HitKind; room: "classic" | "couture" | "day"; card: number; n: number };
type RoomPick = "all" | Row["room"];
const DAYS = [7, 30, 90, 365] as const;
const T = {
  pl: { lead: "Tylko liczby, bez osób. Liczone od dnia włączenia, w pokojach czytań i w karcie dnia.", days: { 7: "7 dni", 30: "30 dni", 90: "3 miesiące", 365: "Rok" }, rooms: { all: "Wszystko", classic: "Tarot", couture: "Tarot Couture", day: "Karta dnia" }, kinds: { out: "Wychodzi", saved: "Zachowana", piece: "Prowadzi do sklepu", report: "Prowadzi do pogłębionego czytania" }, of: "na 100 wyjść", none: "Nie ma jeszcze liczb za ten okres. Pojawią się po pierwszych czytaniach.", bad: "Tabela klasyfikacji nie jest jeszcze gotowa w bazie danych.", wait: "Liczę…", more: "Pokaż wszystkie", less: "Pokaż mniej", total: "Karty wyłożone", never: "Jeszcze nie wyszły" },
  en: { lead: "Numbers only, no people. Counted from the day it was switched on, in the reading rooms and in the card of the day.", days: { 7: "7 days", 30: "30 days", 90: "3 months", 365: "A year" }, rooms: { all: "Everything", classic: "Tarot", couture: "Tarot Couture", day: "Card of the day" }, kinds: { out: "Comes out", saved: "Kept", piece: "Leads to the shop", report: "Leads to a deeper reading" }, of: "per 100 times out", none: "No numbers for this period yet. They appear after the first readings.", bad: "The table of the ranking is not ready in the database yet.", wait: "Counting…", more: "Show all", less: "Show fewer", total: "Cards laid", never: "Not out yet" },
  it: { lead: "Solo numeri, nessuna persona. Si conta dal giorno in cui è stata accesa, nelle stanze di lettura e nella carta del giorno.", days: { 7: "7 giorni", 30: "30 giorni", 90: "3 mesi", 365: "Un anno" }, rooms: { all: "Tutto", classic: "Tarocchi", couture: "Tarocchi Couture", day: "Carta del giorno" }, kinds: { out: "Esce", saved: "Conservata", piece: "Porta al negozio", report: "Porta a una lettura approfondita" }, of: "ogni 100 uscite", none: "Per questo periodo non ci sono ancora numeri. Arrivano dopo le prime letture.", bad: "La tabella della classifica non è ancora pronta nel database.", wait: "Conto…", more: "Mostra tutte", less: "Mostra meno", total: "Carte stese", never: "Non ancora uscite" },
};
const KINDS: HitKind[] = ["out", "saved", "piece", "report"];

export function Ranking() {
  const L = adminLang(useLocale()), t = T[L], [faces, setFaces] = useState<Record<number, string>>({}), [days, setDays] = useState<(typeof DAYS)[number]>(30), [room, setRoom] = useState<RoomPick>("all"), [by, setBy] = useState<HitKind>("out"), [rows, setRows] = useState<Row[] | null | "bad">(null), [all, setAll] = useState(false);
  useEffect(() => { let off = false; setRows(null); void supabaseBrowser().rpc("card_rank", { p_days: days }).then(({ data, error }) => { if (!off) setRows(error ? "bad" : (data as Row[]).map((r) => ({ ...r, n: Number(r.n) }))); }); return () => { off = true; }; }, [days]);
  useEffect(() => { let off = false; void fetch(`/api/tarot-read?room=classic&deck=venus&lang=${L}`).then((r) => (r.ok ? r.json() : [])).then((f: { n: number; img: string }[]) => { if (!off) setFaces(Object.fromEntries(f.map((x) => [x.n, x.img]))); }, () => undefined); return () => { off = true; }; }, [L]);
  const list = useMemo(() => {
    if (!rows || rows === "bad") return [];
    const m = new Map<number, Record<HitKind, number>>();
    for (const r of rows) if (room === "all" || r.room === room) { const x = m.get(r.card) ?? { out: 0, saved: 0, piece: 0, report: 0 }; x[r.kind] += r.n; m.set(r.card, x); }
    return [...m].map(([n, x]) => ({ n, ...x })).sort((a, b) => b[by] - a[by] || b.out - a.out || a.n - b.n);
  }, [rows, room, by]);
  const top = Math.max(1, ...list.map((x) => x[by])), sum = list.reduce((a, x) => a + x.out, 0), num = new Intl.NumberFormat(L), shown = (all ? list : list.slice(0, 20)).filter((x) => x[by] > 0), never = Array.from({ length: 78 }, (_, i) => i + 1).filter((n) => !list.some((x) => x.n === n && x.out));
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15"), soft = "text-[14px] text-black/60 dark:text-white/60";
  return (
    <Card>
      <p className={cn(soft, "max-w-3xl text-[15px] leading-relaxed")}>{t.lead}</p>
      <div className="mt-5 flex flex-wrap gap-2">{DAYS.map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={chip(days === d)}>{t.days[d]}</button>)}</div>
      <div className="mt-2.5 flex flex-wrap gap-2">{(Object.keys(t.rooms) as RoomPick[]).map((k) => <button key={k} type="button" aria-pressed={room === k} onClick={() => setRoom(k)} className={chip(room === k)}>{t.rooms[k]}</button>)}</div>
      {rows === null ? <p role="status" className="py-12 text-[15px]">{t.wait}</p> : rows === "bad" ? <p role="alert" className="py-12 text-[15px]">{t.bad}</p> : !list.length ? <p className="py-12 text-[15px]">{t.none}</p> : (
        <>
          <p className="mt-6 text-[15px]"><span className="font-display text-[2rem] leading-none">{num.format(sum)}</span> <span className={soft}>{t.total}</span></p>
          <div role="tablist" className="hov-noscrollbar mt-5 flex gap-1 overflow-x-auto border-b border-black/10 dark:border-white/12">{KINDS.map((k) => <button key={k} type="button" role="tab" aria-selected={by === k} onClick={() => { setBy(k); setAll(false); }} className={cn("min-h-12 shrink-0 border-b-2 px-3.5 text-[15px] whitespace-nowrap", by === k ? "border-[#B08D57]" : "border-transparent text-black/60 dark:text-white/60")}>{t.kinds[k]}</button>)}</div>
          {shown.length ? <ol className="mt-2 divide-y divide-black/8 dark:divide-white/10">{shown.map((x, i) => { const img = faces[x.n]; return (
            <li key={x.n} className="grid grid-cols-[28px_36px_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 sm:gap-x-4">
              <span className={cn(soft, "text-right tabular-nums")}>{i + 1}</span>
              <span className="block aspect-[2/3] overflow-hidden rounded-[4px] bg-black/8 dark:bg-white/10">{img && <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />}</span>
              <span className="min-w-0"><span className="block truncate text-[15.5px]">{cardName(x.n, L)}</span><span className="mt-1.5 block h-1.5 rounded-full bg-black/6 dark:bg-white/10"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${Math.max(1.5, (x[by] / top) * 100)}%` }} /></span></span>
              <span className="text-right"><span className="block text-[16px] tabular-nums">{num.format(x[by])}</span>{by !== "out" && x.out > 0 && <span className={cn(soft, "block text-[13px] whitespace-nowrap")}>{num.format(Math.round((x[by] / x.out) * 100))} {t.of}</span>}</span>
            </li>
          ); })}</ol> : <p className="py-10 text-[15px]">{t.none}</p>}
          {list.filter((x) => x[by] > 0).length > 20 && <button type="button" onClick={() => setAll(!all)} className="mt-4 min-h-11 text-[15px] underline underline-offset-4">{all ? t.less : t.more}</button>}
          {by === "out" && never.length > 0 && never.length < 78 && <details className="mt-6 border-t border-black/10 pt-4 dark:border-white/12"><summary className="min-h-11 cursor-pointer text-[15px]">{t.never}: {never.length}</summary><p className="mt-1 text-[15px] leading-relaxed text-black/70 dark:text-white/70">{never.map((n) => cardName(n, L)).join(" · ")}</p></details>}
        </>
      )}
    </Card>
  );
}
