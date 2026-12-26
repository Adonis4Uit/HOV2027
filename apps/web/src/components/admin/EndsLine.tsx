"use client";
/** Admin › Plan › What expires (idea E31): everything that ends by itself in the next weeks, on one line of time. */
import { useState, useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { ExpKind, Expiring } from "@/lib/expiring";
import { l, pill, soft } from "./studio/kit";
import { Card } from "./ui";

type L = "pl" | "en" | "it";
const K: Record<ExpKind, { n: Record<L, string>; icon: IconName }> = {
  code: { n: l("Kody rabatowe", "Discount codes", "Codici sconto"), icon: "gift" }, sale: { n: l("Ceny promocyjne", "Sale prices", "Prezzi in saldo"), icon: "bag" }, velvet: { n: l("Przedpremiery klubu", "Previews of the club", "Anteprime del club"), icon: "eye" },
  hold: { n: l("Odłożone rzeczy", "Pieces kept aside", "Capi messi da parte"), icon: "heart" }, gift: { n: l("Prezenty klubu", "Gifts of the club", "Regali del club"), icon: "gift" }, points: { n: l("Podarowane punkty", "Points given away", "Punti regalati"), icon: "star" },
  premium: { n: l("Premium", "Premium", "Premium"), icon: "venus" }, auction: { n: l("Aukcje", "Auctions", "Aste"), icon: "chart" }, campaign: { n: l("Kampanie", "Campaigns", "Campagne"), icon: "globe" }, plan: { n: l("Plan", "Plan", "Programma"), icon: "sun" },
};
const T = {
  lead: l("Rabaty, prezenty, punkty, odłożone rzeczy, promocje i kampanie, które kończą się same w ciągu 60 dni.", "Discounts, gifts, points, pieces kept aside, sales and campaigns that end by themselves within 60 days.", "Sconti, regali, punti, capi messi da parte, saldi e campagne che finiscono da soli entro 60 giorni."),
  all: l("Wszystko", "Everything", "Tutto"), none: l("Nic nie wygasa w tym czasie.", "Nothing expires in this time.", "Non scade niente in questo periodo."), open: l("Otwórz", "Open", "Apri"),
  g: [l("Właśnie wygasło", "Just expired", "Appena scaduto"), l("Dziś", "Today", "Oggi"), l("Jutro", "Tomorrow", "Domani"), l("W tym tygodniu", "This week", "Questa settimana"), l("W tym miesiącu", "This month", "Questo mese"), l("Później", "Later", "Più avanti")],
};
export function EndsLine({ items, lang, now }: { items: Expiring[]; lang: L; now: string }) {
  const [k, setK] = useState<ExpKind | "">(""), at = new Date(now), noon = new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime(), shown = k ? items.filter((x) => x.kind === k) : items;
  // Days are those of this device: drawn only in the browser, never first in the time of the server.
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const kinds = (Object.keys(K) as ExpKind[]).map((x) => [x, items.filter((i) => i.kind === x).length] as const).filter(([, n]) => n);
  const group = (x: Expiring) => { const t = Date.parse(x.at), day = Math.floor((t - noon) / 86_400_000); return t < at.getTime() ? 0 : day <= 0 ? 1 : day === 1 ? 2 : day < 7 ? 3 : day < 30 ? 4 : 5; };
  const when = (x: Expiring) => { const d = new Date(x.at), g = group(x); return new Intl.DateTimeFormat(lang, g === 1 || g === 2 ? { hour: "2-digit", minute: "2-digit" } : g === 3 ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" }).format(d); };
  return (
    <div className="space-y-6">
      <p className={cn("max-w-3xl", soft)}>{T.lead[lang]}</p>
      {kinds.length > 1 && <div className="flex flex-wrap gap-2"><button type="button" aria-pressed={!k} className={pill(!k)} onClick={() => setK("")}>{T.all[lang]} <span className="opacity-60">{items.length}</span></button>{kinds.map(([x, n]) => <button key={x} type="button" aria-pressed={k === x} className={pill(k === x)} onClick={() => setK(k === x ? "" : x)}><Icon name={K[x].icon} className="h-4 w-4" />{K[x].n[lang]} <span className="opacity-60">{n}</span></button>)}</div>}
      {!shown.length && <Card><p className="py-6 text-center text-[15px]">{T.none[lang]}</p></Card>}
      {ready && T.g.map((g, i) => {
        const rows = shown.filter((x) => group(x) === i); if (!rows.length) return null;
        return (
          <section key={i}>
            <h2 className={cn("font-display text-2xl", i === 0 && "opacity-60")}>{g[lang]}</h2>
            <ol className={cn("mt-3 ml-2 border-l", i === 1 || i === 2 ? "border-[#B08D57]" : "border-black/15 dark:border-white/20", i === 0 && "opacity-60")}>
              {rows.map((x) => (
                <li key={x.kind + x.id} className="relative pl-6">
                  <span aria-hidden className={cn("absolute top-[1.35rem] -left-[5px] h-2.5 w-2.5 rounded-full", i === 1 || i === 2 ? "bg-[#B08D57]" : "bg-black/30 dark:bg-white/40")} />
                  <Link href={x.href} className="grid items-center gap-x-5 gap-y-0.5 rounded-lg px-3 py-3 transition hover:bg-black/[0.03] sm:grid-cols-[7.5rem_1fr_auto] dark:hover:bg-white/[0.04]">
                    <time dateTime={x.at} className="text-[15px] tabular-nums text-black/65 dark:text-white/65">{when(x)}</time>
                    <span className="min-w-0"><span className="block text-[16px] leading-snug break-words">{x.name}</span>{x.note && <span className="block text-[15px] leading-snug text-black/60 dark:text-white/60">{x.note}</span>}</span>
                    <span className="inline-flex items-center gap-2 text-[15px] text-black/60 dark:text-white/60"><Icon name={K[x.kind].icon} className="h-4 w-4" />{K[x.kind].n[lang]}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
