"use client";
// H57: before the market. What it costs to be there, what the pieces cost, and how many must be sold before one earns.
import { useFormatter } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { l, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

type Calc = { name: string; day: string; stand: number; travel: number; food: number; other: number; price: number; cost: number; off: number; bring: number };
const T = {
  title: l("Ile trzeba sprzedać", "How much to sell", "Quanto bisogna vendere"), lead: l("Policz to przed targiem. Cena i koszt są już podpowiedziane z Twoich rzeczy.", "Work it out before the market. Price and cost are already suggested from your pieces.", "Fai il conto prima del mercato. Prezzo e costo sono già suggeriti dai tuoi capi."),
  name: l("Targ", "Market", "Mercato"), day: l("Dzień", "Day", "Giorno"), stand: l("Stoisko", "Stand", "Banco"), travel: l("Dojazd", "Travel", "Viaggio"), food: l("Jedzenie i nocleg", "Food and night", "Pasti e notte"), other: l("Inne", "Other", "Altro"), price: l("Średnia cena w sklepie", "Average shop price", "Prezzo medio in negozio"), cost: l("Średni koszt zakupu", "Average purchase cost", "Costo medio d'acquisto"), off: l("Rabat na targu, %", "Market discount, %", "Sconto al mercato, %"), bring: l("Ile rzeczy zabierasz", "Pieces you bring", "Capi che porti"),
  even: l("Od {n} sprzedanych rzeczy wychodzisz na zero, od {m} zarabiasz.", "At {n} pieces you break even, from {m} you earn.", "Con {n} capi vai in pari, da {m} guadagni."), never: l("Przy tej cenie każda rzecz sprzedaje się poniżej kosztu: podnieś cenę albo zmniejsz rabat.", "At this price every piece sells below its cost: raise the price or lower the discount.", "A questo prezzo ogni capo si vende sotto il costo: alza il prezzo o riduci lo sconto."), out: l("Wydatki dnia", "Expenses of the day", "Spese della giornata"), each: l("Zostaje z jednej rzeczy", "Left from one piece", "Resta da ogni capo"), take: l("Utarg na zero", "Takings to break even", "Incasso per il pareggio"), sold: l("Gdy sprzedasz {n}", "If you sell {n}", "Se ne vendi {n}"), less: l("Zabierasz mniej rzeczy, niż trzeba sprzedać.", "You are bringing fewer pieces than you must sell.", "Porti meno capi di quanti ne servono."), save: l("Zapisz ten targ", "Save this market", "Salva questo mercato"), saved: l("Zapisane tylko na Twoim koncie", "Saved in your account only", "Salvato solo nel tuo account"), mine: l("Zapisane targi", "Saved markets", "Mercati salvati"), open: l("Otwórz", "Open", "Apri"), del: l("Usuń", "Delete", "Elimina"), tax: l("Rachunek nie uwzględnia podatków ani prowizji karty.", "Taxes and card fees are not counted here.", "Il conto non comprende tasse e commissioni della carta."),
};
const NUM = ["stand", "travel", "food", "other", "price", "cost", "off", "bring"] as const;
export function MarketCalc({ price, cost }: { /** The averages of the shop today, in PLN. */ price: number; cost: number }) {
  const L = useL(), fmt = useFormatter(), toast = useToast(), store = useItems<Calc>("marketcalc"), blank: Calc = { name: "", day: "", stand: 0, travel: 0, food: 0, other: 0, price, cost, off: 10, bring: 40 }, [c, setC] = useState<Calc>(blank), [ref, setRef] = useState("");
  const zl = (n: number) => `${fmt.number(Math.round(n))} zł`, out = c.stand + c.travel + c.food + c.other, net = c.price * (1 - Math.min(90, c.off) / 100), each = net - c.cost, n = each > 0 ? Math.ceil(out / each) : 0, steps = each > 0 ? [...new Set([Math.max(1, Math.round(c.bring / 4)), Math.max(1, Math.round(c.bring / 2)), c.bring])].filter((x) => x > 0) : [];
  return (
    <Card title={T.title[L]}>
      <p className="max-w-2xl text-[15px] leading-relaxed opacity-70">{T.lead[L]}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4"><div className="col-span-2 sm:col-span-3"><Field label={T.name[L]}><input value={c.name} maxLength={80} onChange={(e) => setC({ ...c, name: e.target.value })} className={inputClass} /></Field></div><div className="col-span-2 sm:col-span-1"><Field label={T.day[L]}><input type="date" value={c.day} onChange={(e) => setC({ ...c, day: e.target.value })} className={inputClass} /></Field></div>{NUM.map((k) => <Field key={k} label={T[k][L]}><input type="number" min={0} inputMode="decimal" value={c[k] || ""} placeholder="0" onChange={(e) => setC({ ...c, [k]: Math.max(0, Number(e.target.value) || 0) })} className={inputClass} /></Field>)}</div>
        <div className="rounded-2xl bg-[#17151A] p-6 text-[#F3E9DD]" aria-live="polite">
          <p className="font-display text-[1.6rem] leading-snug">{each > 0 ? T.even[L].replace("{n}", String(n)).replace("{m}", String(n + 1)) : T.never[L]}</p>
          <dl className="mt-5 space-y-2 text-[16px]">{([[T.out, out], [T.each, each], ...(each > 0 ? [[T.take, n * net] as const] : [])] as const).map(([k, v]) => <div key={k.en} className="flex justify-between gap-4 border-t border-white/12 pt-2"><dt className="opacity-75">{k[L]}</dt><dd>{zl(v)}</dd></div>)}{steps.map((s) => <div key={s} className="flex justify-between gap-4 border-t border-white/12 pt-2"><dt className="opacity-75">{T.sold[L].replace("{n}", String(s))}</dt><dd className={cn(s * each - out < 0 ? "text-[#F0A08C]" : "text-[#E7CB93]")}>{s * each - out > 0 ? "+" : ""}{zl(s * each - out)}</dd></div>)}</dl>
          {each > 0 && n > c.bring && <p role="alert" className="mt-4 text-[15px] text-[#F0A08C]">{T.less[L]}</p>}<p className="mt-4 text-[14.5px] leading-relaxed opacity-65">{T.tax[L]}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={!c.name.trim()} onClick={async () => { const r = ref || `m-${Date.now().toString(36)}`; await store.put(r, c); setRef(r); toast(T.saved[L]); }} className={btnPrimary}>{T.save[L]}</button></div>
      {!!store.items?.length && <><h3 className="mt-8 font-display text-xl">{T.mine[L]}</h3><ul className="mt-2 divide-y divide-black/8 dark:divide-white/10">{store.items.map((x) => <li key={x.ref} className="flex flex-wrap items-center gap-x-4 py-3"><span className="min-w-0 flex-1 text-[16px]">{x.data.name}{x.data.day && <span className="opacity-60">, {fmt.dateTime(new Date(`${x.data.day}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric" })}</span>}</span><button type="button" onClick={() => { setC({ ...blank, ...x.data }); setRef(x.ref); }} className={btnGhost}>{T.open[L]}</button><button type="button" onClick={() => { void store.drop(x.ref); if (ref === x.ref) setRef(""); }} className="min-h-11 px-2 text-[15px] underline underline-offset-4">{T.del[L]}</button></li>)}</ul></>}
    </Card>
  );
}
