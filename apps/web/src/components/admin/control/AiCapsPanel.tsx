"use client";
// Admin, Control, «Ceiling of the AI spending» (F14): the most a day and a month for each function. At 80% it warns, at 100% the reading without AI takes its place.
import { Fragment, useCallback, useEffect, useState } from "react";
import { AI_GROUPS, type AiCap, type AiCaps, type AiGroup, type AiSpend, capFill, GROUP_NAME, normalizeAiCaps, spendAll } from "@/lib/control";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "../ui";

const T = {
  lead: l("Dla każdej funkcji możesz ustawić, ile razy dziennie i miesięcznie wolno jej zapytać AI, i ile dolarów wydać w miesiącu. Puste pole znaczy bez limitu. Przy 80% dostajesz ostrzeżenie w panelu, przy 100% funkcja milknie, a na jej miejscu zostaje czytanie bez AI. Pierwszego dnia miesiąca wszystko liczy się od nowa.", "For every function you can set how many times a day and a month it may ask the AI, and how many dollars it may spend in a month. An empty field means no ceiling. At 80% you get a warning in the dashboard, at 100% the function goes quiet and the reading without AI stays in its place. On the first of the month everything starts again.", "Per ogni funzione puoi decidere quante volte al giorno e al mese può chiedere all'IA, e quanti dollari può spendere in un mese. Un campo vuoto vuol dire senza limite. All'80% ricevi un avviso nel pannello, al 100% la funzione tace e al suo posto resta la lettura senza IA. Il primo del mese si riparte da zero."),
  on: l("Limity włączone", "Ceilings on", "Tetti accesi"), day: l("Dziś", "Today", "Oggi"), month: l("W tym miesiącu", "This month", "Questo mese"), usd: l("Wydane w miesiącu", "Spent this month", "Speso nel mese"), capD: l("Najwięcej dziennie", "Most a day", "Massimo al giorno"), capM: l("Najwięcej miesięcznie", "Most a month", "Massimo al mese"), capU: l("Dolary miesięcznie", "Dollars a month", "Dollari al mese"),
  save: l("Zapisz limity", "Save the ceilings", "Salva i tetti"), back: l("Usuń wszystkie limity", "Remove every ceiling", "Togli tutti i tetti"), saved: l("Zapisano", "Saved", "Salvato"), err: l("Nie zapisało się. Spróbuj jeszcze raz.", "It was not saved. Try again.", "Non si è salvato. Riprova."), none: l("bez limitu", "no ceiling", "senza limite"), full: l("Limit osiągnięty: teraz działa bez AI.", "Ceiling reached: now it works without AI.", "Tetto raggiunto: adesso funziona senza IA."), near: l("Blisko limitu: {n}%", "Near the ceiling: {n}%", "Vicino al tetto: {n}%"), hint: l("Rozsądny początek: 5 dolarów miesięcznie na wszystko razem.", "A sensible start: 5 dollars a month for everything together.", "Un buon inizio: 5 dollari al mese per tutto insieme."), use: l("Ustaw tak", "Set it so", "Imposta così"),
  free: l("Kwoty liczą modele płatne. Darmowe i te z abonamentu kosztują 0, więc dla nich ważna jest liczba pytań.", "The amounts count the paid models. The free ones and those of a subscription cost 0, so for them the number of questions matters.", "Le cifre contano i modelli a pagamento. Quelli gratuiti e in abbonamento costano 0, quindi per loro conta il numero di domande."),
};
export function AiCapsPanel({ initial }: { initial: AiCaps }) {
  const L = useL(), toast = useToast(), [caps, setCaps] = useState(initial), [spend, setSpend] = useState<AiSpend | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const { data } = await supabaseBrowser().rpc("ai_spend_admin" as never); setSpend((data as AiSpend | null) ?? {}); }, []);
  useEffect(() => { void load(); }, [load]);
  const put = async (v: AiCaps) => { const n = normalizeAiCaps(v); setBusy(true); const r = await setSetting("ai_caps", n); setBusy(false); if (!r.ok) return toast(T.err[L], "error"); setCaps(n); toast(T.saved[L], "ok"); };
  const set = (g: AiGroup | "all", k: keyof AiCap, v: string) => setCaps({ ...caps, [g]: { ...caps[g], [k]: v === "" ? undefined : Math.max(0, Number(v)) } });
  const Row = ({ g }: { g: AiGroup | "all" }) => { const s = (g === "all" ? spendAll(spend ?? {}) : spend?.[g]) ?? { d: 0, m: 0, usd: 0 }, f = caps.on ? capFill(caps[g], s) : 0, has = f > 0 || !!(caps[g]?.d || caps[g]?.m || caps[g]?.usd); return (
    <li className="grid gap-x-8 gap-y-4 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      <div className="min-w-0">
        <p className={cn("leading-snug", g === "all" ? "font-display text-2xl" : "text-[17px]")}>{GROUP_NAME[g][L]}</p>
        <p className={cn(soft, "mt-1 tabular-nums")}>{T.day[L]} {s.d}, {T.month[L].toLowerCase()} {s.m}, {Number(s.usd).toFixed(2)} $</p>
        {has && <div className="mt-2.5 h-2 max-w-md overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><span className={cn("block h-full rounded-full", f >= 1 ? "bg-red-600" : f >= 0.8 ? "bg-amber-500" : "bg-emerald-600")} style={{ width: `${Math.min(100, Math.max(f * 100, 1.5))}%` }} /></div>}
        {f >= 0.8 && <p className={cn("mt-1.5 text-[15px]", f >= 1 ? "text-red-700 dark:text-red-300" : "text-amber-800 dark:text-amber-300")}>{f >= 1 ? T.full[L] : T.near[L].replace("{n}", String(Math.round(f * 100)))}</p>}
      </div>
      <div className="grid grid-cols-3 items-end gap-3">{([["d", T.capD, 1], ["m", T.capM, 1], ["usd", T.capU, 0.5]] as const).map(([k, n, step]) => <label key={k} className="flex h-full flex-col justify-between text-sm leading-snug"><span className="mb-1.5">{n[L]}</span><input type="number" inputMode="decimal" min={0} step={step} value={caps[g]?.[k] ?? ""} placeholder={T.none[L]} onChange={(e) => set(g, k, e.target.value)} className={cn(inputClass, "h-12 tabular-nums placeholder:text-[13px]")} /></label>)}</div>
    </li>
  ); };
  return (
    <div className="space-y-5">
      <Card>
        <p className={cn(soft, "max-w-3xl")}>{T.lead[L]}</p><p className={cn(soft, "mt-2 max-w-3xl")}>{T.free[L]}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4"><button type="button" role="switch" aria-checked={caps.on} onClick={() => void put({ ...caps, on: !caps.on })} className="flex min-h-11 items-center gap-3 text-[16px]"><span className={cn("relative inline-flex h-6 w-11 shrink-0 rounded-full transition", caps.on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition", caps.on && "translate-x-5")} /></span>{T.on[L]}</button>
          {!Object.keys(caps).some((k) => k !== "on") && <p className="flex flex-wrap items-center gap-3 text-[15px]">{T.hint[L]}<button type="button" onClick={() => void put({ on: true, all: { usd: 5 } })} className={btnGhost}>{T.use[L]}</button></p>}</div>
      </Card>
      <Card>
        <ul className={cn("divide-y divide-black/[0.06] dark:divide-white/10", !caps.on && "opacity-55")}>{Row({ g: "all" })}{AI_GROUPS.map((g) => <Fragment key={g}>{Row({ g })}</Fragment>)}</ul>
        <div className="mt-4 flex md:sticky md:bottom-3 flex-wrap gap-2 rounded-xl bg-white/90 py-2 backdrop-blur dark:bg-[#1A171D]/90"><button type="button" disabled={busy} onClick={() => void put(caps)} className={cn(btnPrimary, "!h-12 !px-6")}>{T.save[L]}</button><button type="button" disabled={busy} onClick={() => void put({ on: caps.on })} className={cn(btnGhost, "!h-12")}>{T.back[L]}</button></div>
      </Card>
    </div>
  );
}
