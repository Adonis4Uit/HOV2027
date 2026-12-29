"use client";
/** Admin › Settings: how things are paid (N96). Money and Venus Points, or money only: everywhere, or thing by thing. */
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { normalizePay, PAY_COSTS, PAY_DEFAULT, PAY_ITEMS, type PayItem, type PayRule } from "@/lib/pay-rule";
import { setSetting } from "@/lib/save-setting";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  t: l("Pieniądze i Punkty Wenus", "Money and Venus Points", "Denaro e punti Venus"), x: l("Jedna zasada dla wszystkiego, co płatne na stronie i w HOV APP. Ubrania płaci się zawsze pieniędzmi.", "One rule for everything that is paid on the site and in HOV APP. Garments are always paid with money.", "Una regola sola per tutto quello che si paga sul sito e nell'HOV APP. I capi si pagano sempre in denaro."),
  both: l("Pieniądze albo punkty", "Money or points", "Denaro o punti"), bothT: l("Kto kupuje, wybiera sposób. Punkty można kupić w pakietach w HOV APP.", "Whoever buys chooses. Points can be bought in packs in HOV APP.", "Chi compra sceglie. I punti si comprano a pacchetti nell'HOV APP."), money: l("Tylko pieniądze", "Money only", "Solo denaro"), moneyT: l("Ceny w punktach i pakiety punktów znikają wszędzie. To, co w HOV APP kosztowało punkty, należy wtedy do Premium.", "Prices in points and the packs of points disappear everywhere. What cost points in HOV APP then belongs to Premium.", "I prezzi in punti e i pacchetti di punti spariscono ovunque. Quello che nell'HOV APP costava punti passa a Premium."),
  each: l("Gdzie przyjmujesz punkty", "Where points are accepted", "Dove accetti i punti"), rate: l("Punkty za 1 zł", "Points for 1 zł", "Punti per 1 zł"), rateT: l("Przykład: 149 zł = {n} pkt", "Example: 149 zł = {n} points", "Esempio: 149 zł = {n} punti"),
  own: l("Cena w punktach ustalona ręcznie", "Prices in points set by hand", "Prezzi in punti scelti a mano"), ownT: l("Puste pole = policzona z ceny w złotych.", "Empty = worked out from the price in złoty.", "Vuoto = calcolato dal prezzo in złoty."), save: l("Zapisz", "Save", "Salva"), saved: l("Zapisano", "Saved", "Salvato"), back: l("Przywróć domyślne", "Back to default", "Torna al predefinito"),
};
const ITEM: Record<PayItem, ReturnType<typeof l>> = { live: l("Stół na żywo", "The live table", "Tavolo dal vivo"), reading: l("Czytania pisemne", "Written readings", "Letture scritte"), book: l("Moja książka", "My book", "Il mio libro"), style: l("Matryca i konsultacje stylu", "Matrix and consultations of style", "Matrice e consulenze di stile"), report: l("Raporty HOV", "Reports of HOV", "Report di HOV"), app: l("Części HOV APP", "Parts of HOV APP", "Parti dell'HOV APP") };
const COST: Record<(typeof PAY_COSTS)[number], ReturnType<typeof l>> = { live: ITEM.live, livePair: l("Stół dla dwojga", "The table for two", "Tavolo per due"), astral: l("Czytanie: astrologia", "Reading: astrology", "Lettura: astrologia"), matrix: l("Czytanie: Macierz", "Reading: Matrix", "Lettura: Matrice"), complete: l("Czytanie: pełne", "Reading: complete", "Lettura: completa"), numerology: l("Czytanie: numerologia", "Reading: numerology", "Lettura: numerologia"), book: ITEM.book, style_pack: l("Pełna Matryca", "The whole Matrix", "La Matrice completa"), style_online: l("Szafa online", "Wardrobe online", "Armadio online"), style_home: l("Szafa w domu", "Wardrobe at home", "Armadio a casa"), style_shopping: l("Wspólne zakupy", "Shopping together", "Acquisti insieme"), style_look: l("Osobisty wizerunek", "A personal look", "Look personale") };

export function PayRuleCard({ rule }: { rule: PayRule }) {
  const L = useL(), toast = useToast(), router = useRouter(), loc = useLocale(), [busy, start] = useTransition(), [v, setV] = useState(rule), inp = cn(inputClass, "mt-1.5 block w-full");
  const save = (x: PayRule) => start(async () => { const n = normalizePay(x), r = await setSetting("pay", n); if (r.ok) { setV(n); toast(T.saved[L]); router.refresh(); } else toast(r.error, "error"); });
  return (
    <Card>
      <h2 id="pay" className="scroll-mt-28 font-display text-2xl">{T.t[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{T.x[L]}</p>
      <div role="radiogroup" aria-label={T.t[L]} className="mt-5 grid gap-3 md:grid-cols-2">{([true, false] as const).map((on) => <button key={String(on)} type="button" role="radio" aria-checked={v.points === on} onClick={() => setV({ ...v, points: on })} className={cn("rounded-[18px] border p-5 text-left transition-colors", v.points === on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/12 hover:border-black/30 dark:border-white/15 dark:hover:border-white/35")}><span className="block font-display text-[1.35rem] leading-tight">{T[on ? "both" : "money"][L]}</span><span className={cn("mt-1.5 block", soft)}>{T[on ? "bothT" : "moneyT"][L]}</span></button>)}</div>
      {v.points && <div className="mt-7 grid gap-x-10 gap-y-7 xl:grid-cols-2">
        <fieldset><legend className="text-[16px]">{T.each[L]}</legend><div className="mt-2">{PAY_ITEMS.map((k) => <label key={k} className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={v.items[k]} onChange={(e) => setV({ ...v, items: { ...v.items, [k]: e.target.checked } })} className="h-5 w-5 shrink-0 accent-[#1C1B1A] dark:accent-[#C9A46A]" />{ITEM[k][L]}</label>)}</div>
          <label className="mt-4 block max-w-56 text-[15px]">{T.rate[L]}<NumInput type="number" min={0.1} max={100} step={0.1} value={v.rate} onChange={(e) => setV({ ...v, rate: Number(e.target.value) || PAY_DEFAULT.rate })} className={inp} /></label><p className={cn("mt-2", soft)}>{T.rateT[L].replace("{n}", Math.ceil(149 * v.rate).toLocaleString(loc))}</p></fieldset>
        <fieldset><legend className="text-[16px]">{T.own[L]}</legend><p className={cn("mt-1", soft)}>{T.ownT[L]}</p><div className="mt-3 grid gap-4 sm:grid-cols-2">{PAY_COSTS.map((k) => <label key={k} className="block text-[15px]">{COST[k][L]}<input type="number" inputMode="numeric" min={0} value={v.costs[k] ?? ""} onChange={(e) => { const c = { ...v.costs }; if (Number(e.target.value) > 0) c[k] = Number(e.target.value); else delete c[k]; setV({ ...v, costs: c }); }} className={inp} /></label>)}</div></fieldset>
      </div>}
      <div className="mt-6 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={() => save(PAY_DEFAULT)} className={btnGhost}>{T.back[L]}</button><button type="button" disabled={busy} onClick={() => save(v)} className={btnPrimary}>{T.save[L]}</button></div>
    </Card>
  );
}
