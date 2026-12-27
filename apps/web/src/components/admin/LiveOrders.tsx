"use client";
/** Admin › The live table: what is waiting for money, and what has to be given back (N96). */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { formatMoney } from "@/components/bag/BagProvider";
import { cn } from "@/lib/cn";
import { liveOrder } from "@/lib/live";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, Card } from "./ui";

type Row = { id: string; number: number; code: string; price: number; currency: "PLN" | "EUR"; points: number; status: string; method: string | null; refund_due: boolean; is_test: boolean; created_at: string; who: { full_name: string | null } | null };
const T = {
  t: l("Płatności stołu", "Payments of the table", "Pagamenti del tavolo"), none: l("Nic nie czeka.", "Nothing is waiting.", "Niente in attesa."), paid: l("Pieniądze wpłynęły", "The money arrived", "I soldi sono arrivati"), gift: l("Podaruj czytanie", "Offer the reading", "Offri la lettura"), back: l("Zwrócone", "Given back", "Restituiti"),
  due: l("Do zwrotu: stół zamknięto przed pierwszą kartą", "To give back: the table closed before the first card", "Da restituire: il tavolo si è chiuso prima della prima carta"), test: l("test", "test", "prova"), bad: l("Nie udało się", "It did not work", "Non è riuscito"), done: l("Zapisane", "Saved", "Fatto"),
  way: { transfer: l("przelew", "bank transfer", "bonifico"), blik: l("BLIK", "BLIK", "BLIK"), points: l("punkty", "points", "punti"), gift: l("podarowane", "offered", "offerta"), test: l("test", "test", "prova") } as Record<string, ReturnType<typeof l>>, open: l("sposób jeszcze niewybrany", "way not chosen yet", "metodo non ancora scelto"),
};
export function LiveOrders() {
  const L = useL(), loc = useLocale(), toast = useToast(), [rows, setRows] = useState<Row[] | null>(null);
  const load = useCallback(async () => { const { data } = await supabaseBrowser().from("live_orders" as never).select("id, number, code, price, currency, points, status, method, refund_due, is_test, created_at, who:profiles!live_orders_user_id_fkey(full_name)").or("status.eq.pending,refund_due.eq.true").order("created_at", { ascending: false }).limit(60); setRows((data ?? []) as unknown as Row[]); }, []);
  useEffect(() => { void load(); }, [load]);
  const act = async (id: string, a: "paid" | "gift" | "refund") => { const e = await liveOrder(id, a); toast(e ? T.bad[L] : T.done[L], e ? "error" : undefined); void load(); };
  return (
    <Card>
      <h2 className="font-display text-2xl">{T.t[L]}</h2>
      {rows && !rows.length && <p className={cn("mt-3", soft)}>{T.none[L]}</p>}
      {!!rows?.length && <ul className="mt-3 divide-y divide-black/10 dark:divide-white/12">{rows.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4"><div className="min-w-0 flex-1 basis-64"><p className="text-[17px]">LIVE-{r.number} · {r.who?.full_name || r.code}{r.is_test && ` (${T.test[L]})`}</p><p className={soft}>{formatMoney(Number(r.price), r.currency, loc)} · {T.way[r.method ?? ""]?.[L] ?? T.open[L]} · {new Date(r.created_at).toLocaleString(loc, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p>{r.refund_due && <p className="mt-1 text-[15.5px] text-red-700 dark:text-red-300">{T.due[L]}</p>}</div>
        <div className="flex flex-wrap gap-2">{r.refund_due ? <button type="button" onClick={() => void act(r.id, "refund")} className={btnGhost}>{T.back[L]}</button> : <><button type="button" onClick={() => void act(r.id, "paid")} className={btnGhost}>{T.paid[L]}</button><button type="button" onClick={() => void act(r.id, "gift")} className={btnGhost}>{T.gift[L]}</button></>}</div></li>)}</ul>}
    </Card>
  );
}
