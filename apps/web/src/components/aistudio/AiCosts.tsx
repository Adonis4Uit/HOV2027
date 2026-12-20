"use client";
/**
 * Costs of the AI, as true as possible:
 * - real cost per call = the charge reported by the provider (NanoGPT, OpenRouter), or tokens × list price for paid models;
 *   0 for free services and for models included in an active subscription;
 * - subscriptions = fixed monthly fees, counted apart (editable here, "Default" puts back the checked plans);
 * - hypothetical cost = the same tokens at the list price of the cheapest paid route (what free use would cost).
 * Data: hov-ai op "costs" (table vision_calls, columns cost_usd, est_usd, billing).
 */
import { useEffect, useState, useTransition } from "react";
import { useLocale } from "next-intl";
import { aiBalance, aiCosts, aiPrices, type Costs } from "@/lib/ai-client";
import { AI_DEFAULT, AI_PROVIDERS, SUB_PLANS, type AiSettings, type AiSub } from "@/lib/ai-settings";
import { NumInput } from "@/components/ui/NumInput";
import { ProviderSwitches, saveAi } from "./AiControl";
import { ModelChip } from "./ModelChip";
import { BILL_CLS, usd } from "./ModelCard";

const T = {
  en: {
    kind: "Type", kSub: "Monthly subscription", kCredit: "Prepaid API credit (pay per use)", kFree: "Free tier", credit: "Credit left (USD)", creditAt: "updated", upd: "Read now", updMan: "This service does not tell its credit: type it by hand", order: "The writers always use free services first, then subscriptions, then pay per use.", 
    title: "Costs and use, real and hypothetical", period: "Period", realApi: "Paid per token (real)", subs: "Subscriptions in the period", total: "Total really spent",
    est: "Hypothetical cost of all use", saved: "Saved (free + subscriptions)", tokens: "Tokens in / out", calls: "calls", byModel: "By model", none: "No calls in this period.",
    free: "free", sub: "subscription", paid: "paid", mySubs: "Your subscriptions (monthly fees)", plan: "Plan", perMonth: "USD / month", active: "active", add: "Add a subscription",
    save: "Save", reset: "Default", resetAsk: "Put back the default subscriptions?", saved2: "Saved", remove: "Remove", provider: "Service", refresh: "Refresh the price lists", refreshed: "Price lists read again",
    help: "Real = what you really paid. Hypothetical = what the same tokens would cost at list price on a paid service: it shows the value of the free AIs and of the subscriptions. Prices are read live from NanoGPT and OpenRouter (cached 6 hours).",
    checked: "Plans checked on 17/12/2026:", subNote: "Models included in an active subscription cost 0 per call; the fee is added once for the period.", loading: "Loading…", realS: "real", estS: "hypothetical",
  },
  it: {
    kind: "Tipo", kSub: "Abbonamento mensile", kCredit: "Credito API prepagato (a consumo)", kFree: "Gratuito (free tier)", credit: "Credito rimasto (USD)", creditAt: "aggiornato", upd: "Leggi adesso", updMan: "Questo servizio non dice il credito: scrivilo a mano", order: "I generatori usano sempre prima i servizi gratuiti, poi gli abbonamenti, poi quelli a consumo.", 
    title: "Costi e consumi, reali e ipotetici", period: "Periodo", realApi: "A pagamento per token (reale)", subs: "Abbonamenti nel periodo", total: "Totale speso davvero",
    est: "Costo ipotetico di tutto l'uso", saved: "Risparmiato (gratis + abbonamenti)", tokens: "Token in / out", calls: "chiamate", byModel: "Per modello", none: "Nessuna chiamata in questo periodo.",
    free: "gratis", sub: "abbonamento", paid: "a pagamento", mySubs: "I tuoi abbonamenti (canoni mensili)", plan: "Piano", perMonth: "USD / mese", active: "attivo", add: "Aggiungi un abbonamento",
    save: "Salva", reset: "Predefiniti", resetAsk: "Rimettere gli abbonamenti predefiniti?", saved2: "Salvato", remove: "Togli", provider: "Servizio", refresh: "Rileggi i listini", refreshed: "Listini riletti",
    help: "Reale = quello che hai pagato davvero. Ipotetico = quanto costerebbero gli stessi token a prezzo di listino su un servizio a pagamento: mostra il valore delle IA gratuite e degli abbonamenti. I prezzi si leggono dal vivo da NanoGPT e OpenRouter (aggiornati ogni 6 ore).",
    checked: "Piani verificati il 17/12/2026:", subNote: "I modelli inclusi in un abbonamento attivo costano 0 a chiamata; il canone si aggiunge una volta per il periodo.", loading: "Carico…", realS: "reale", estS: "ipotetico",
  },
  pl: {
    kind: "Rodzaj", kSub: "Abonament miesięczny", kCredit: "Przedpłacony kredyt API (za użycie)", kFree: "Darmowy limit", credit: "Pozostały kredyt (USD)", creditAt: "zaktualizowano", upd: "Odczytaj teraz", updMan: "Ta usługa nie podaje kredytu: wpisz go ręcznie", order: "Generatory zawsze używają najpierw darmowych usług, potem abonamentów, potem płatnych za użycie.", 
    title: "Koszty i zużycie, rzeczywiste i hipotetyczne", period: "Okres", realApi: "Płatne za tokeny (rzeczywiste)", subs: "Subskrypcje w okresie", total: "Łącznie wydane naprawdę",
    est: "Hipotetyczny koszt całego użycia", saved: "Zaoszczędzone (darmowe + subskrypcje)", tokens: "Tokeny we / wy", calls: "wywołań", byModel: "Według modelu", none: "Brak wywołań w tym okresie.",
    free: "darmowe", sub: "subskrypcja", paid: "płatne", mySubs: "Twoje subskrypcje (opłaty miesięczne)", plan: "Plan", perMonth: "USD / mies.", active: "aktywna", add: "Dodaj subskrypcję",
    save: "Zapisz", reset: "Domyślne", resetAsk: "Przywrócić domyślne subskrypcje?", saved2: "Zapisano", remove: "Usuń", provider: "Usługa", refresh: "Wczytaj cenniki ponownie", refreshed: "Cenniki wczytane",
    help: "Rzeczywisty = to, co naprawdę zapłaciłeś. Hipotetyczny = ile kosztowałyby te same tokeny według cennika płatnej usługi: pokazuje wartość darmowych AI i subskrypcji. Ceny czytane na żywo z NanoGPT i OpenRouter (odświeżane co 6 godzin).",
    checked: "Plany sprawdzone 17.12.2026:", subNote: "Modele w aktywnej subskrypcji kosztują 0 za wywołanie; opłata dodawana jest raz za okres.", loading: "Ładowanie…", realS: "rzeczywisty", estS: "hipotetyczny",
  },
};

export function AiCosts({ ai }: { ai: AiSettings }) {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  const [days, setDays] = useState(30);
  const [c, setC] = useState<Costs | null>(null);
  const [err, setErr] = useState("");
  const [subs, setSubs] = useState<AiSub[]>(ai.subs ?? AI_DEFAULT.subs);
  const [base, setBase] = useState(JSON.stringify(ai.subs ?? AI_DEFAULT.subs));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const load = () => { setC(null); setErr(""); void aiCosts(days).then((r) => (r.ok ? setC(r) : setErr("error" in r ? r.error : "error"))); };
  useEffect(load, [days]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (next: AiSub[]) => start(async () => {
    const r = await saveAi({ subs: next }, ai);
    setMsg(r.ok ? t.saved2 : "Error");
    if (r.ok) { setBase(JSON.stringify(next)); load(); }
  });
  const dirty = JSON.stringify(subs) !== base;
  const setSub = (i: number, patch: Partial<AiSub>) => setSubs((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const total = (c?.real ?? 0) + (c?.subsPeriod ?? 0);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-black/[0.08] bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[11px] tracking-[0.18em] text-black/55 uppercase dark:text-white/55">{t.title}</h3>
          <div className="flex flex-wrap gap-1">
            {[1, 7, 30, 90, 365].map((d) => <button key={d} type="button" onClick={() => setDays(d)} className={`h-8 rounded-full px-3 text-xs ${d === days ? "bg-[#B08D57] text-white" : "border border-black/10 dark:border-white/15"}`}>{d}d</button>)}
          </div>
        </div>
        {!c && !err && <p className="mt-4 text-sm opacity-60">{t.loading}</p>}
        {err && <p className="mt-4 text-sm text-red-700 dark:text-red-300">{err}</p>}
        {c && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <Box k={t.realApi} v={usd(c.real)} />
              <Box k={t.subs} v={usd(c.subsPeriod)} sub={`$${c.subsMonth}/${t.perMonth.split("/")[1]?.trim() ?? "m"}`} />
              <Box k={t.total} v={usd(total)} strong />
              <Box k={t.est} v={usd(c.est)} />
              <Box k={t.saved} v={usd(Math.max(0, c.est - c.real))} />
              <Box k={t.tokens} v={`${c.tin.toLocaleString()} / ${c.tout.toLocaleString()}`} />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-black/50 dark:text-white/50">{t.help}</p>
            <h4 className="mt-5 text-xs font-medium">{t.byModel}</h4>
            {!c.models.length ? <p className="mt-2 text-sm opacity-60">{t.none}</p> : (
              <ul className="mt-2 divide-y divide-black/[0.05] dark:divide-white/10">
                {c.models.map((m) => (
                  <li key={m.model} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ModelChip id={m.model} className="min-w-0 flex-1" />
                      {m.billing && <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${BILL_CLS[m.billing] ?? ""}`}>{t[m.billing as "free" | "sub" | "paid"] ?? m.billing}</span>}
                    </div>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-black/55 dark:text-white/55">
                      <span>{m.calls} {t.calls} · {m.calls ? Math.round((m.ok / m.calls) * 100) : 0}%</span>
                      <span>{m.tin.toLocaleString()} / {m.tout.toLocaleString()} tok</span>
                      <span><b className="text-black/80 dark:text-white/80">{usd(m.real)}</b> {t.realS}</span>
                      <span>{usd(m.est)} {t.estS}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => void aiPrices().then(() => { setMsg(t.refreshed); load(); })} className="mt-4 h-9 rounded-full border border-black/10 px-4 text-xs dark:border-white/15">{t.refresh}</button>
          </>
        )}
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[11px] tracking-[0.18em] text-black/55 uppercase dark:text-white/55">{t.mySubs}</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { if (window.confirm(t.resetAsk)) { setSubs(AI_DEFAULT.subs); save(AI_DEFAULT.subs); } }} className="h-9 rounded-full border border-black/10 px-4 text-xs dark:border-white/15">{t.reset}</button>
            <button type="button" disabled={!dirty || pending} onClick={() => save(subs)} className="h-9 rounded-full bg-[#B08D57] px-4 text-xs text-white disabled:opacity-40">{t.save}</button>
          </div>
        </div>
        {msg && <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">{msg}</p>}
        <p className="mt-2 text-[11px] text-black/50 dark:text-white/50">{t.subNote} {t.order}</p>
        <ul className="mt-3 space-y-3">
          {subs.map((x, i) => (
            <li key={i} className="grid gap-2 rounded-lg border border-black/[0.06] p-3 sm:grid-cols-[1fr_1fr_110px_auto] sm:items-end dark:border-white/10">
              <label className="block min-w-0">
                <span className="text-[11px] text-black/55 dark:text-white/55">{t.provider}</span>
                <select value={x.p} onChange={(e) => setSub(i, { p: e.target.value })} className="mt-1 h-10 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15">
                  {AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}
                </select>
              </label>
              <label className="block min-w-0">
                <span className="text-[11px] text-black/55 dark:text-white/55">{t.plan}</span>
                <input list={`plans-${i}`} value={x.plan} onChange={(e) => { const pl = SUB_PLANS[x.p]?.find((q) => q.plan === e.target.value); setSub(i, { plan: e.target.value, ...(pl ? { usd: pl.usd } : {}) }); }} className="mt-1 h-10 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" />
                <datalist id={`plans-${i}`}>{(SUB_PLANS[x.p] ?? []).map((q) => <option key={q.plan} value={q.plan}>{`$${q.usd} · ${q.what}`}</option>)}</datalist>
              </label>
              <label className="block min-w-0">
                <span className="text-[11px] text-black/55 dark:text-white/55">{t.perMonth}</span>
                <NumInput type="number" min={0} step={0.5} value={x.usd} onChange={(e) => setSub(i, { usd: Math.max(0, Number(e.target.value) || 0) })} className="mt-1 h-10 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" />
              </label>
              <div className="flex items-center gap-3 sm:pb-2">
                <label className="flex items-center gap-1.5 text-xs whitespace-nowrap"><input type="checkbox" checked={x.on} onChange={(e) => setSub(i, { on: e.target.checked })} />{t.active}</label>
                <button type="button" onClick={() => setSubs((l) => l.filter((_, j) => j !== i))} className="text-xs whitespace-nowrap text-red-700 dark:text-red-300">{t.remove}</button>
              </div>
              {SUB_PLANS[x.p]?.find((q) => q.plan === x.plan) && <p className="text-[11px] text-black/50 sm:col-span-4 dark:text-white/50">{SUB_PLANS[x.p]!.find((q) => q.plan === x.plan)!.what}</p>}
              <div className="grid gap-2 sm:col-span-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="block min-w-0">
                  <span className="text-[11px] text-black/55 dark:text-white/55">{t.kind}</span>
                  <select value={x.mode ?? "sub"} onChange={(e) => setSub(i, { mode: e.target.value as AiSub["mode"] })} className="mt-1 h-10 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15">
                    <option value="sub">{t.kSub}</option><option value="credit">{t.kCredit}</option><option value="free">{t.kFree}</option>
                  </select>
                </label>
                {x.mode === "credit" && (
                  <label className="block min-w-0">
                    <span className="text-[11px] text-black/55 dark:text-white/55">{t.credit}{x.creditAt ? ` · ${t.creditAt} ${new Date(x.creditAt).toLocaleDateString()}` : ""}</span>
                    <NumInput type="number" min={0} step={0.01} value={x.credit ?? 0} onChange={(e) => setSub(i, { credit: Math.max(0, Number(e.target.value) || 0), creditAt: new Date().toISOString() })} className="mt-1 h-10 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" />
                  </label>
                )}
                {x.mode === "credit" && <button type="button" className="h-10 rounded-md border border-black/10 px-3 text-xs dark:border-white/15" onClick={async () => { const r = await aiBalance(x.p); if (r.ok && r.usd != null) setSub(i, { credit: r.usd, creditAt: new Date().toISOString() }); else setMsg(r.error === "manual" ? t.updMan : String(r.error ?? "")); }}>{t.upd}</button>}
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setSubs((l) => [...l, { p: "nano", plan: "", usd: 0, on: true }])} className="mt-3 h-9 rounded-full border border-dashed border-black/20 px-4 text-xs dark:border-white/25">+ {t.add}</button>
        <details className="mt-4 text-xs text-black/60 dark:text-white/60">
          <summary className="cursor-pointer">{t.checked}</summary>
          <ul className="mt-2 space-y-1">{Object.entries(SUB_PLANS).flatMap(([p, l]) => l.map((q) => <li key={p + q.plan}><b>{AI_PROVIDERS.find((x) => x.k === p)?.name ?? p} {q.plan}</b> · ${q.usd} · {q.what}</li>))}</ul>
        </details>
      </div>
      <ProviderSwitches ai={ai} />
    </div>
  );
}

function Box({ k, v, sub, strong }: { k: string; v: string; sub?: string; strong?: boolean }) {
  return (
    <div className={`min-w-0 rounded-lg p-3 ${strong ? "bg-[#B08D57]/12 ring-1 ring-[#B08D57]/40" : "bg-black/[0.03] dark:bg-white/[0.05]"}`}>
      <p className="text-[11px] leading-tight text-black/55 dark:text-white/55">{k}</p>
      <p className={`mt-1 text-lg leading-none break-words ${strong ? "font-semibold" : ""}`}>{v}</p>
      {sub && <p className="mt-1 text-[11px] text-black/45 dark:text-white/45">{sub}</p>}
    </div>
  );
}
