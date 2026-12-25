"use client";
import { useFormatter, useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import type { ProductInput } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { type HintPast, priceHint } from "@/lib/price-hint";
import { supabaseBrowser } from "@/lib/supabase/client";
import { btnGhost } from "./ui";

const T = {
  pl: {
    title: "Cena podpowiadana", between: "między {a} a {b}", use: "Wpisz tę cenę", used: "To jest cena, którą masz.", why: "Skąd ta cena", shut: "Zwiń", real: "Z {n} podobnych rzeczy naprawdę sprzedanych.", asked: "Za mało sprzedanych podobnych rzeczy: to średnia z {n} cen w witrynie, więc traktuj ją ostrożnie.",
    fast: "Takie rzeczy znikają szybko (zwykle w {d} dni): możesz zacząć od wyższej ceny.", fair: "Takie rzeczy czekają zwykle {d} dni.", slow: "Takie rzeczy czekają długo (zwykle {d} dni): lepiej zacząć niżej.", none: "Podpowiedź pojawi się, gdy w House of Venus będą co najmniej dwie podobne rzeczy (ta sama kategoria albo marka).", wait: "Szukam podobnych rzeczy…",
    sold: "sprzedana", soldIn: "sprzedana po {d} dniach", window: "w witrynie", above: "Twoja cena jest o {p}% wyższa.", below: "Twoja cena jest o {p}% niższa.", like: { category: "ta sama kategoria", fabric: "ta sama tkanina", maker: "ta sama marka", time: "te same lata", state: "ten sam stan" },
  },
  en: {
    title: "Suggested price", between: "between {a} and {b}", use: "Write this price", used: "This is the price you have.", why: "Where it comes from", shut: "Close", real: "From {n} similar pieces really sold.", asked: "Too few similar pieces sold so far: this is the average of {n} prices in the window, so take it with care.",
    fast: "Pieces like this leave quickly (usually {d} days): you can start higher.", fair: "Pieces like this usually wait {d} days.", slow: "Pieces like this wait long (usually {d} days): better to start lower.", none: "The hint appears when House of Venus has at least two similar pieces (same category or maker).", wait: "Looking for similar pieces…",
    sold: "sold", soldIn: "sold after {d} days", window: "in the window", above: "Your price is {p}% higher.", below: "Your price is {p}% lower.", like: { category: "same category", fabric: "same fabric", maker: "same maker", time: "same years", state: "same condition" },
  },
  it: {
    title: "Prezzo consigliato", between: "tra {a} e {b}", use: "Metti questo prezzo", used: "È il prezzo che hai già.", why: "Da dove viene", shut: "Chiudi", real: "Da {n} capi simili venduti davvero.", asked: "Ancora pochi capi simili venduti: è la media di {n} prezzi in vetrina, quindi prendilo con prudenza.",
    fast: "Capi così vanno via in fretta (di solito {d} giorni): puoi partire più in alto.", fair: "Capi così aspettano di solito {d} giorni.", slow: "Capi così aspettano a lungo (di solito {d} giorni): meglio partire più in basso.", none: "Il consiglio compare quando in casa ci sono almeno due capi simili (stessa categoria o stessa marca).", wait: "Cerco i capi simili…",
    sold: "venduto", soldIn: "venduto dopo {d} giorni", window: "in vetrina", above: "Il tuo prezzo è più alto del {p}%.", below: "Il tuo prezzo è più basso del {p}%.", like: { category: "stessa categoria", fabric: "stesso tessuto", maker: "stessa marca", time: "stessi anni", state: "stesse condizioni" },
  },
};
type Row = { id: string; title: string; category: string; maker: string | null; year: number | null; era: string | null; fabric: string | null; condition: string | null; price: number; status: string; created_at: string };
type Line = { product_id: string | null; price: number; orders: { created_at: string; status: string; is_test: boolean | null; currency: string; fx_rate: number | null } | null };
let shop: Promise<HintPast[]> | null = null;

/** Read once for each visit to the editor: the whole shop, with what was really paid (test orders do not count). */
const loadShop = () => (shop ??= (async () => {
  const sb = supabaseBrowser();
  const [{ data: rows }, { data: lines }] = await Promise.all([
    sb.from("products").select("id, title, category, maker, year, era, fabric, condition, price, status, created_at").in("status", ["available", "reserved", "sold"]).limit(2000),
    sb.from("order_items").select("product_id, price, orders(created_at, status, is_test, currency, fx_rate)").not("product_id", "is", null).limit(2000),
  ]);
  const paid = new Map<string, { pln: number; at: number }>();
  for (const x of (lines ?? []) as unknown as Line[]) if (x.product_id && x.orders && !x.orders.is_test && ["paid", "shipped", "delivered"].includes(x.orders.status)) paid.set(x.product_id, { pln: Number(x.price) * (x.orders.currency === "EUR" ? Number(x.orders.fx_rate) || 4.3 : 1), at: Date.parse(x.orders.created_at) });
  return ((rows ?? []) as Row[]).map((r) => { const o = paid.get(r.id); return { ...r, price: Number(r.price), paid: o?.pln ?? Number(r.price), sold: r.status === "sold" || !!o, days: o ? Math.max(0, Math.round((o.at - Date.parse(r.created_at)) / 864e5)) : null }; });
})().catch(() => []));

/** Under the price of a piece (Admin › Pieces). */
export function PriceHint({ p, onUse }: { p: ProductInput; onUse: (n: number) => void }) {
  const on = useFeature("priceHint"), t = T[useLocale() as "it"] ?? T.en, fmt = useFormatter(), [past, setPast] = useState<HintPast[] | null>(null), [open, setOpen] = useState(false);
  useEffect(() => { if (!on) return; shop = null; let live = true; void loadShop().then((x) => { if (live) setPast(x); }); return () => { live = false; }; }, [on]);
  if (!on) return null;
  const money = (n: number) => fmt.number(n, { style: "currency", currency: "PLN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const h = past ? priceHint(p, past) : null, gap = h && p.price ? Math.round((p.price / h.price - 1) * 100) : 0;
  return (
    <section aria-label={t.title} className="rounded-lg bg-[#B08D57]/[0.09] p-4 dark:bg-[#C6A15B]/10">
      <h3 className="text-sm font-medium">{t.title}</h3>
      {!past ? <p className="mt-2 animate-pulse text-sm">{t.wait}</p> : !h ? <p className="mt-2 text-sm leading-relaxed text-black/65 dark:text-white/65">{t.none}</p> : (
        <>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="font-display text-3xl leading-none">{money(h.price)}</span><span className="text-sm text-black/65 dark:text-white/65">{t.between.replace("{a}", money(h.low)).replace("{b}", money(h.high))}</span></p>
          <p className="mt-2.5 text-sm leading-relaxed">{(h.real ? t.real : t.asked).replace("{n}", String(h.n))}{h.pace && h.days != null ? ` ${t[h.pace].replace("{d}", String(h.days))}` : ""}{p.price > 0 && Math.abs(gap) >= 8 ? ` ${(gap > 0 ? t.above : t.below).replace("{p}", String(Math.abs(gap)))}` : ""}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            {p.price === h.price ? <span className="text-sm">{t.used}</span> : <button type="button" onClick={() => onUse(h.price)} className={cn(btnGhost, "border-[#B08D57] bg-white dark:bg-transparent")}>{t.use}</button>}
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex h-10 items-center text-sm underline decoration-[#B08D57] underline-offset-4">{open ? t.shut : t.why}</button>
          </div>
          {open && (
            <ul className="mt-3 divide-y divide-black/8 border-t border-black/8 dark:divide-white/10 dark:border-white/10">
              {h.lines.map((x) => (
                <li key={x.id} className="py-2.5 text-sm">
                  <span className="flex items-baseline justify-between gap-3"><Link href={`/admin/products/${x.id}`} target="_blank" className="min-w-0 truncate underline decoration-black/20 underline-offset-4 hover:decoration-[#B08D57] dark:decoration-white/25">{x.title}</Link><span className="shrink-0 font-medium">{money(x.paid)}</span></span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-black/60 dark:text-white/60">{[x.sold ? (x.days != null ? t.soldIn.replace("{d}", String(x.days)) : t.sold) : t.window, ...x.like.map((k) => t.like[k])].join(", ")}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
