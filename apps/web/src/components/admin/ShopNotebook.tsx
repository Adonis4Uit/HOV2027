"use client";
// Admin › Notebook (H55): every day of the shop in three lines, written by itself; a line of one's own can be added below.
import { useFormatter } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { copyText } from "@/lib/copy-text";
import { useItems } from "@/lib/my-items";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, inputClass } from "./ui";

export type Day = { d: string; orders: number; pln: number; sold: string[]; readings: number; written: number; live: number; messages: number; questions: number; offers: number; people: number; visits: number };
const T = {
  today: l("Dzisiaj", "Today", "Oggi"), yest: l("Wczoraj", "Yesterday", "Ieri"), wait: l("Notatnik zacznie się pisać po aktualizacji bazy danych N102.", "The notebook starts writing after the N102 database update.", "Il quaderno comincia a scriversi dopo l'aggiornamento N102 del database."),
  s0: l("Bez sprzedaży.", "No sales.", "Nessuna vendita."), s1: l("Sprzedaż: {o}, razem {p} zł. {t}", "Sales: {o}, {p} zł in all. {t}", "Vendite: {o}, in tutto {p} zł. {t}"), r0: l("Żadnych czytań.", "No readings.", "Nessuna lettura."), m0: l("Nikt nie pisał.", "Nobody wrote.", "Non ha scritto nessuno."), r: l("Czytania", "Readings", "Letture"), m: l("Napisali do nas", "They wrote to us", "Ci hanno scritto"),
  part: { readings: l("zamówione {n}", "{n} asked for", "{n} richieste"), written: l("napisane {n}", "{n} written", "{n} scritte"), live: l("na żywo {n}", "{n} live", "{n} dal vivo"), messages: l("wiadomości {n}", "messages {n}", "messaggi {n}"), questions: l("pytania o rzeczy {n}", "questions about pieces {n}", "domande sui capi {n}"), offers: l("propozycje ceny {n}", "price offers {n}", "proposte di prezzo {n}") },
  foot: l("{v} odwiedzin, {n} nowych kont", "{v} visits, {n} new accounts", "{v} visite, {n} account nuovi"), note: l("Dopisz coś od siebie…", "Add a line of your own…", "Aggiungi una riga tua…"), copy: l("Skopiuj tydzień", "Copy the week", "Copia la settimana"), copied: l("Skopiowane", "Copied", "Copiato"), more: l("Wcześniejsze dni", "Earlier days", "Giorni precedenti"), orders: l("Zamówienia", "Orders", "Ordini"), inbox: l("Wiadomości", "Messages", "Messaggi"), sum: l("Ten tydzień", "This week", "Questa settimana"),
};
function Note({ v, on }: { v: string; on: (x: string) => void }) { const L = useL(), [x, setX] = useState(v); useEffect(() => setX(v), [v]); return <input value={x} maxLength={400} onChange={(e) => setX(e.target.value)} onBlur={() => x !== v && on(x)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} placeholder={T.note[L]} aria-label={T.note[L]} className={`${inputClass} mt-4`} />; }
export function ShopNotebook() {
  const L = useL(), fmt = useFormatter(), toast = useToast(), [n, setN] = useState(14), [days, setDays] = useState<Day[] | null>(null), [bad, setBad] = useState(false), notes = useItems<{ t: string }>("daybook");
  useEffect(() => { void supabaseBrowser().rpc("shop_days" as never, { p_days: n } as never).then(({ data, error }) => { setBad(!!error); setDays((data as unknown as Day[]) ?? []); }); }, [n]);
  if (bad) return <p className="text-[16px] leading-relaxed">{T.wait[L]}</p>;
  if (!days) return <p className="text-[16px] opacity-60">…</p>;
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(v[k] ?? "")), money = (x: number) => fmt.number(Math.round(x)), name = (d: Day, i: number) => (i === 0 ? T.today[L] : i === 1 ? T.yest[L] : fmt.dateTime(new Date(`${d.d}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long" }));
  const join = (d: Day, head: string, none: string, ks: readonly (keyof typeof T.part)[]) => { const x = ks.filter((k) => Number(d[k])).map((k) => T.part[k][L].replace("{n}", String(d[k]))); return x.length ? `${head}: ${x.join(", ")}.` : none; };
  const lines = (d: Day) => [d.orders ? fill(T.s1[L], { o: d.orders, p: money(d.pln), t: d.sold.length ? `${d.sold.slice(0, 4).join(", ")}${d.sold.length > 4 ? "…" : ""}.` : "" }).trim() : T.s0[L], join(d, T.r[L], T.r0[L], ["readings", "written", "live"]), join(d, T.m[L], T.m0[L], ["messages", "questions", "offers"])];
  const note = (d: string) => (notes.items ?? []).find((x) => x.ref === d)?.data.t ?? "", week = days.slice(0, 7), sum = (k: "orders" | "pln" | "readings" | "messages" | "visits") => week.reduce((a, d) => a + Number(d[k]), 0);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <ol className="overflow-hidden rounded-2xl border border-black/[0.07] bg-[#FFFDF8] dark:border-white/10 dark:bg-white/[0.03]">{days.map((d, i) => <li key={d.d} className="border-b border-black/[0.07] p-5 last:border-0 sm:p-7 dark:border-white/10"><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2 className="font-display text-2xl leading-tight first-letter:uppercase">{name(d, i)}</h2><p className="text-[15px] opacity-60">{fill(T.foot[L], { v: money(d.visits), n: d.people })}</p></div><div className="mt-3 space-y-1.5 text-[17px] leading-relaxed">{lines(d).map((x, k) => <p key={k}>{x}</p>)}</div><Note v={note(d.d)} on={(x) => void (x.trim() ? notes.put(d.d, { t: x.trim().slice(0, 400) }, new Date(`${d.d}T12:00:00Z`).toISOString()) : notes.drop(d.d))} /></li>)}</ol>
      <aside className="space-y-4 lg:sticky lg:top-24"><div className="rounded-2xl bg-[#17151A] p-6 text-[#F3E9DD]"><p className="text-[15px] text-[#E7CB93]">{T.sum[L]}</p><p className="mt-2 font-display text-4xl leading-none">{money(sum("pln"))} zł</p><p className="mt-4 text-[15.5px] leading-relaxed">{fill(T.s1[L], { o: sum("orders"), p: money(sum("pln")), t: "" })}</p><p className="mt-1 text-[15.5px] leading-relaxed">{fill(T.foot[L], { v: money(sum("visits")), n: week.reduce((a, d) => a + d.people, 0) })}</p></div>
        <button type="button" onClick={async () => { await copyText(week.map((d, i) => `${name(d, i)}\n${lines(d).join("\n")}${note(d.d) ? `\n${note(d.d)}` : ""}`).join("\n\n")); toast(T.copied[L]); }} className={`${btnGhost} w-full justify-center`}>{T.copy[L]}</button>
        {n < 90 && <button type="button" onClick={() => setN(n === 14 ? 45 : 90)} className={`${btnGhost} w-full justify-center`}>{T.more[L]}</button>}
        <p className="flex flex-wrap gap-x-5 text-[15px]"><Link href="/admin/orders" className="inline-flex min-h-11 items-center underline underline-offset-4">{T.orders[L]}</Link><Link href="/admin/inbox" className="inline-flex min-h-11 items-center underline underline-offset-4">{T.inbox[L]}</Link></p></aside>
    </div>
  );
}
