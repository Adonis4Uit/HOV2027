"use client";
/**
 * Admin › Astro › One price list (idea E15): everything a reading costs, on one page. Nothing new is saved: the rules and credits are those of HOV APP › Access
 * (app_plans), the readings written by hand those of Settings (reading_prices), the reports those of Reports (ai_gen). Only the group touched is written.
 */
import { useMemo, useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link, useRouter } from "@/i18n/navigation";
import { ACCESS_DEFAULT, ACCESS_DEFS, type Gate, type GateMode } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import type { GenSettings } from "@/lib/gen";
import { setSetting } from "@/lib/save-setting";
import type { AppPlans, ReadingPrices } from "@/lib/settings";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnPrimary, Card, inputClass } from "./ui";

const T = {
  onl: l("Czytania na stronie i w aplikacji", "Readings on the site and in the app", "Letture sul sito e nell'app"),
  onlT: l("Podstawowe czytanie jest zawsze darmowe. Płatne są tylko poziomy pogłębione i te funkcje, dla których wybierzesz kredyty lub Premium.", "The basic reading is always free. Only the deep levels are paid, and the features for which you choose credits or Premium.", "La lettura di base è sempre gratis. Si pagano solo i livelli approfonditi e le funzioni per cui scegli crediti o Premium."),
  groups: { tarot: l("Tarot", "Tarot", "Tarocchi"), number: l("Liczby", "Numbers", "Numeri"), matrix: l("Matryca", "Matrix", "Matrice"), sky: l("Niebo", "Sky", "Cielo"), talk: l("Rozmowa", "Talk", "Conversazione") },
  mode: { free: l("Darmowe", "Free", "Gratis"), either: l("Premium lub kredyty", "Premium or credits", "Premium o crediti"), premium: l("Tylko Premium", "Premium only", "Solo Premium"), credits: l("Tylko kredyty", "Credits only", "Solo crediti") } as Record<GateMode, Record<"pl" | "en" | "it", string>>,
  credits: l("Kredyty", "Credits", "Crediti"), how: l("Jak się otwiera", "How it opens", "Come si apre"), about: l("około {a}", "about {a}", "circa {a}"), free: l("bezpłatnie", "free", "gratis"), inPremium: l("w Premium", "in Premium", "nel Premium"),
  packs: l("Jeden kredyt kosztuje od {a} do {b} (paczki: {c}).", "One credit costs from {a} to {b} (packs: {c}).", "Un credito costa da {a} a {b} (pacchetti: {c})."), packsGo: l("Zmień paczki i Premium", "Change packs and Premium", "Cambia pacchetti e Premium"),
  hand: l("Odczyty pisane przez Ciebie", "Readings written by you", "Letture scritte da te"), eur: l("EUR (puste = kurs dnia)", "EUR (empty = rate of the day)", "EUR (vuoto = cambio del giorno)"),
  rep: l("Raporty o niebie, liczbach i kartach", "Reports about sky, numbers and cards", "Report su cielo, numeri e carte"), repT: l("Wyłączone raporty są wyszarzone. Cena przekreślona to cena sprzed promocji.", "Reports switched off are greyed. The crossed price is the one before the offer.", "I report spenti sono in grigio. Il prezzo barrato è quello prima dell'offerta."),
  now: l("Cena", "Price", "Prezzo"), old: l("Przekreślona", "Crossed out", "Barrato"), again: l("Ten sam raport po {d} dniach: {p}% mniej.", "The same report after {d} days: {p}% less.", "Lo stesso report dopo {d} giorni: {p}% in meno."),
  save: l("Zapisz tę część", "Save this part", "Salva questa parte"), saved: l("Cennik zapisany", "Price list saved", "Listino salvato"), back: l("Domyślnie: {a}", "Default: {a}", "Predefinito: {a}"),
};
const KINDS: [keyof typeof T.groups, string[]][] = [["tarot", ["tarot", "deep.tarot", "deep.tarotplus"]], ["number", ["deep.number", "deep.numberplus"]], ["matrix", ["matrix", "deep.matrix", "deep.matrixplus", "compat", "deep.compat"]], ["sky", ["natalWheel", "solarReturn", "deep.solar"]], ["talk", ["deep.talk", "ask.report"]]];
const LEGACY = ["selfscan", "matrix", "compat", "tarot"] as const;

export function PriceBook({ plans, hand, gen, rate, names }: { plans: AppPlans; hand: ReadingPrices; gen: GenSettings; rate: number; names: Record<string, string> }) {
  const L = useL(), toast = useToast(), router = useRouter(), [busy, start] = useTransition();
  const [gates, setGates] = useState<Record<string, Gate>>({ ...ACCESS_DEFAULT, ...plans.gates }), [mine, setMine] = useState(hand), [prod, setProd] = useState(gen.products);
  const pln = (n: number) => new Intl.NumberFormat(L, { style: "currency", currency: "PLN", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const unit = useMemo(() => plans.packs.map((p) => p.pln / p.credits).sort((a, b) => a - b), [plans.packs]), top = unit.at(-1) ?? 0;
  const save = (key: string, value: object) => start(async () => { const r = await setSetting(key, value); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); });
  const saveGates = () => { const costs = { ...plans.costs }; for (const k of LEGACY) if (gates[k]) costs[k] = gates[k].cost; save("app_plans", { ...plans, gates, costs }); };
  const set = (k: string, p: Partial<Gate>) => setGates((g) => ({ ...g, [k]: { ...g[k]!, ...p } }));
  const reports = Object.entries(prod).filter(([, p]) => ["matrix", "numerology", "tarot", "astral", "chart", "sky", "venus", "natal"].some((x) => `${p.calc ?? ""}`.toLowerCase().includes(x)) || p.active).sort((a, b) => Number(b[1].active) - Number(a[1].active) || a[1].order - b[1].order);
  const done = (go: () => void) => <div className="mt-6 flex justify-end"><button type="button" disabled={busy} className={btnPrimary} onClick={go}>{T.save[L]}</button></div>;
  const num = cn(inputClass, "w-24 text-right");
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-display text-2xl">{T.onl[L]}</h2>
        <p className={cn("mt-2 max-w-3xl", soft)}>{T.onlT[L]}</p>
        {unit.length > 0 && <p className={cn("mt-2 max-w-3xl", soft)}>{T.packs[L].replace("{a}", pln(Math.round(unit[0]! * 100) / 100)).replace("{b}", pln(Math.round(top * 100) / 100)).replace("{c}", plans.packs.map((p) => `${p.credits} = ${pln(p.pln)}`).join(", "))} <Link href="/admin/hovapp?tab=prices" className="underline underline-offset-4">{T.packsGo[L]}</Link></p>}
        {KINDS.map(([g, ks]) => (
          <section key={g} className="mt-7">
            <h3 className="text-[17px] font-medium">{T.groups[g][L]}</h3>
            <ul className="mt-1 grid gap-x-12 *:border-b *:border-black/[0.07] xl:grid-cols-2 dark:*:border-white/10">
              {ks.map((k) => {
                const def = ACCESS_DEFS.find((x) => x.kind === k), v = gates[k]; if (!def || !v) return null;
                const d = ACCESS_DEFAULT[k]!, pays = v.mode === "credits" || v.mode === "either", moved = d.mode !== v.mode || d.cost !== v.cost;
                return (
                  <li key={k} className="grid items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_auto]">
                    <div className="min-w-0"><p className="text-[15px] leading-snug">{def.label[L]}</p>
                      <p className="mt-0.5 text-[15px] text-black/60 dark:text-white/60">{pays ? T.about[L].replace("{a}", pln(v.cost * top < 5 ? Math.round(v.cost * top * 10) / 10 : Math.round(v.cost * top))) : v.mode === "free" ? T.free[L] : T.inPremium[L]}{moved && <> · <button type="button" className="underline underline-offset-4" onClick={() => set(k, d)}>{T.back[L].replace("{a}", `${T.mode[d.mode][L]}${d.cost ? `, ${d.cost}` : ""}`)}</button></>}</p></div>
                    <div className="flex items-center gap-2">
                      <select aria-label={`${def.label[L]}: ${T.how[L]}`} className={cn(inputClass, "w-44")} value={v.mode} onChange={(e) => set(k, { mode: e.target.value as GateMode })}>{(Object.keys(T.mode) as GateMode[]).map((m) => <option key={m} value={m}>{T.mode[m][L]}</option>)}</select>
                      <NumInput type="number" min={0} disabled={!pays} aria-label={`${def.label[L]}: ${T.credits[L]}`} title={T.credits[L]} className={cn(num, !pays && "opacity-40")} value={v.cost} onChange={(e) => set(k, { cost: Math.max(0, Number(e.target.value) || 0) })} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {done(saveGates)}
      </Card>
        <Card>
          <h2 className="font-display text-2xl">{T.hand[L]}</h2>
          <ul className="mt-3 grid gap-x-12 *:border-b *:border-black/[0.07] xl:grid-cols-2 dark:*:border-white/10">
            {(["matrix", "astral", "numerology", "complete"] as const).map((k) => (
              <li key={k} className="grid items-end gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_auto]">
                <p className="text-[15px] sm:pb-2.5">{names[k]}</p>
                <div className="flex gap-2">
                  <label className="block text-[14px] text-black/60 dark:text-white/60">PLN<NumInput type="number" min={0} className={cn(num, "mt-1 block")} value={mine[k].PLN} onChange={(e) => setMine({ ...mine, [k]: { ...mine[k], PLN: Number(e.target.value) || 0 } })} /></label>
                  <label className="block text-[14px] text-black/60 dark:text-white/60"><span title={T.eur[L]}>EUR</span><input type="number" min={0} step="0.01" className={cn(num, "mt-1 block")} placeholder={`≈ ${Math.round(mine[k].PLN / rate)}`} value={mine[k].EURfix ?? ""} onChange={(e) => setMine({ ...mine, [k]: { ...mine[k], EURfix: Number(e.target.value) > 0 ? Number(e.target.value) : null } })} /></label>
                </div>
              </li>
            ))}
          </ul>
          <p className={cn("mt-2", soft)}>{T.eur[L]}</p>
          {done(() => save("reading_prices", Object.fromEntries(Object.entries(mine).map(([k, v]) => [k, { PLN: v.PLN, EUR: v.EURfix ? v.EURfix : Math.round(v.PLN / rate), EURfix: v.EURfix ?? null }]))))}
        </Card>
        <Card>
          <h2 className="font-display text-2xl">{T.rep[L]}</h2>
          <p className={cn("mt-2", soft)}>{T.repT[L]}{gen.again && gen.again.percent > 0 && ` ${T.again[L].replace("{d}", String(gen.again.days)).replace("{p}", String(gen.again.percent))}`}</p>
          <ul className="mt-3 grid gap-x-12 *:border-b *:border-black/[0.07] xl:grid-cols-2 dark:*:border-white/10">
            {reports.map(([k, p]) => {
              const put = (x: Partial<typeof p.price>) => setProd({ ...prod, [k]: { ...p, price: { ...p.price, ...x } } });
              return (
                <li key={k} className={cn("grid items-end gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_auto]", !p.active && "opacity-55")}>
                  <p className="text-[15px] leading-snug sm:pb-2.5">{p.title[L] || p.title.en || k}</p>
                  <div className="flex gap-2">
                    <label className="block text-[14px] text-black/60 dark:text-white/60">{T.now[L]} · PLN<NumInput type="number" min={0} className={cn(num, "mt-1 block")} value={p.price.pln} onChange={(e) => put({ pln: Number(e.target.value) || 0 })} /></label>
                    <label className="block text-[14px] text-black/60 dark:text-white/60">EUR<NumInput type="number" min={0} className={cn(num, "mt-1 block")} value={p.price.eur} onChange={(e) => put({ eur: Number(e.target.value) || 0 })} /></label>
                    <label className="block text-[14px] text-black/60 dark:text-white/60">{T.old[L]}<NumInput type="number" min={0} className={cn(num, "mt-1 block")} value={p.price.oldPln} onChange={(e) => put({ oldPln: Number(e.target.value) || 0 })} /></label>
                  </div>
                </li>
              );
            })}
          </ul>
          {done(() => save("ai_gen", { ...gen, products: prod }))}
        </Card>
    </div>
  );
}
