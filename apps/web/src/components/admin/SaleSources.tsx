// Dashboard › Statistics › What brought the sale (C45, switch «saleSource»): the last and the first channel of the orders of the period.
import { cleanSource, sourceName } from "@/lib/source";
import { Card } from "./ui";

export type SourceOrder = { data: unknown; total: number };
const T = {
  pl: { title: "Co przyniosło sprzedaż", lead: "Kanał ostatniej wizyty przed zamówieniem i ile zamówień zaczęło się właśnie tam. Tylko klientki, które zgodziły się na „Statystyki”.", none: "W tym okresie żadne zamówienie nie ma znanego źródła.", cols: ["Kanał", "Zamówienia", "Wartość", "Pierwsza wizyta"], camp: "Kampanie", days: "Średnio dni wizyt przed zakupem", miss: "Zamówienia bez zgody na statystyki", page: "Pierwsza strona" },
  en: { title: "What brought the sale", lead: "The channel of the last visit before the order, and how many orders had started there. Only clients who said yes to «Statistics».", none: "No order of this period has a known source.", cols: ["Channel", "Orders", "Value", "First visit"], camp: "Campaigns", days: "Days of visits before buying, on average", miss: "Orders without the yes to statistics", page: "First page" },
  it: { title: "Che cosa ha portato la vendita", lead: "Il canale dell'ultima visita prima dell'ordine, e quanti ordini erano cominciati lì. Solo le clienti che hanno detto sì a «Statistiche».", none: "Nessun ordine di questo periodo ha una provenienza conosciuta.", cols: ["Canale", "Ordini", "Valore", "Prima visita"], camp: "Campagne", days: "Giorni di visite prima di comprare, in media", miss: "Ordini senza il sì alle statistiche", page: "Prima pagina" },
};
export function SaleSources({ orders, all, locale }: { orders: SourceOrder[]; /** All the orders of the period, also without a source. */ all: number; locale: string }) {
  const t = T[locale as "it"] ?? T.en, xs = orders.map((o) => ({ s: cleanSource(o.data), total: o.total })).filter((o) => !!o.s);
  const ch = new Map<string, { n: number; sum: number; first: number }>(), camp = new Map<string, number>(), page = new Map<string, number>();
  const of = (k: string) => { if (!ch.has(k)) ch.set(k, { n: 0, sum: 0, first: 0 }); return ch.get(k)!; };
  for (const { s, total } of xs) {
    const l = of(s!.l.s); l.n++; l.sum += total; of(s!.f.s).first++;
    if (s!.l.c) camp.set(s!.l.c, (camp.get(s!.l.c) ?? 0) + 1);
    if (s!.f.p) { const k = s!.f.p.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/"; page.set(k, (page.get(k) ?? 0) + 1); }
  }
  const rows = [...ch].sort((a, b) => b[1].sum - a[1].sum || b[1].first - a[1].first), max = Math.max(1, ...rows.map((r) => r[1].sum)), top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <Card title={t.title}>
      <p className="max-w-3xl text-sm text-black/60 dark:text-white/60">{t.lead}</p>
      {!xs.length ? <p className="mt-4 text-sm">{t.none}</p> : (
        <>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="text-left text-[13px] text-black/55 dark:text-white/55">{t.cols.map((c, i) => <th key={c} className={`pb-2 font-normal ${i ? "pl-3 text-right" : ""}`}>{c}</th>)}</tr></thead>
            <tbody>{rows.map(([k, r]) => <tr key={k} className="border-t border-black/[0.06] dark:border-white/[0.08]"><td className="py-2.5"><span className="block break-words">{sourceName(k, locale)}</span><span className="mt-1 block h-1 max-w-48 rounded-full bg-[#B08D57]" style={{ width: `${(r.sum / max) * 100}%` }} /></td><td className="pl-3 text-right tabular-nums">{r.n}</td><td className="pl-3 text-right whitespace-nowrap tabular-nums">{Math.round(r.sum).toLocaleString(locale)} zł</td><td className="pl-3 text-right tabular-nums">{r.first}</td></tr>)}</tbody>
          </table>
          <dl className="mt-5 grid gap-x-8 gap-y-3 border-t border-black/[0.06] pt-4 text-sm sm:grid-cols-2 dark:border-white/10">
            <div><dt className="text-[13px] text-black/55 dark:text-white/55">{t.days}</dt><dd className="mt-0.5">{(xs.reduce((a, x) => a + x.s!.n, 0) / xs.length).toLocaleString(locale, { maximumFractionDigits: 1 })}</dd></div>
            {all > orders.length && <div><dt className="text-[13px] text-black/55 dark:text-white/55">{t.miss}</dt><dd className="mt-0.5">{all - orders.length}</dd></div>}
            {([[t.camp, camp], [t.page, page]] as const).map(([k, m]) => m.size > 0 && <div key={k}><dt className="text-[13px] text-black/55 dark:text-white/55">{k}</dt><dd className="mt-0.5 break-words">{top(m).map(([a, n]) => `${a} (${n})`).join(", ")}</dd></div>)}
          </dl>
        </>
      )}
    </Card>
  );
}
