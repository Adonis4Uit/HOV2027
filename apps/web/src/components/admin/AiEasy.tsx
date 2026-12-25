"use client";
/**
 * Admin › AI made simple: one easy page for every AI setting, for people who do not want the advanced pages.
 *  - Home: is the AI on, which services are ready, jobs running now, errors today, one-tap links.
 *  - Reports: for each HOV report one plain choice — Automatic (the house order), Optimized (the most reliable models of
 *    the last 30 days), My models (a short list you pick), My models + Optimized. It writes the same settings as the
 *    advanced pages (ai_gen.products[k].policy.models, marker ai_gen.simple[k]), so the two stay in sync.
 *  - Keys: the services with a green / grey dot and the pasted keys card.
 *  - Terminal: LIVE (every job the AI is doing now, tap = its live terminal, a notice when a new one starts) and the
 *    ARCHIVE (every line of every job and every AI call, searchable).
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { aiProviders, type AiProv } from "@/lib/ai-client";
import { AI_PROVIDERS, type AiSettings } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { gl, type GenOrder, type GenSettings } from "@/lib/gen";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { AiKeysCard } from "./AiKeysCard";
import { OrderDetail } from "./GenProblems";
import { modelStats, optimizedModels, type Stat } from "./GenPolicyEditor";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Lg = "pl" | "en" | "it";
type Pick = "auto" | "opt" | "custom" | "mix";
type Tab = "home" | "reports" | "keys" | "terminal" | "help";
type Ev = { id: number; at: string; order_id: string | null; job: string; level: string; step: string; model: string | null; ms: number | null; msg: string | null };
type Call = { id: number; at: string; kind: string; model: string | null; ok: boolean; ms: number | null; error: string | null };

const T = {
  it: {
    tabs: { home: "Inizio", reports: "Report e modelli", keys: "Chiavi e servizi", terminal: "Terminale", help: "Come funziona" },
    aiOn: "IA accesa", aiOff: "IA spenta", genOn: "Report accesi", genOff: "Report spenti", running: "Lavori in corso", errors: "Errori nelle ultime 24 ore", ready: "Servizi pronti",
    go: { reports: "Scegli i modelli dei report", keys: "Aggiungi una chiave", terminal: "Apri il terminale", adv: "Pagine avanzate" },
    pickTitle: "Chi scrive ogni report", pickLead: "Per ogni report una scelta sola. È la stessa impostazione delle pagine avanzate: cambiarla qui la cambia anche lì.",
    pick: { auto: "Automatico", opt: "Ottimizzato", custom: "I miei modelli", mix: "I miei + ottimizzato" },
    pickH: { auto: "L'ordine di House of Venus (consigliato).", opt: "I modelli più affidabili e veloci degli ultimi 30 giorni, calcolati adesso.", custom: "Solo i modelli che scegli tu, nell'ordine che scegli.", mix: "Prima i tuoi, poi i migliori degli ultimi 30 giorni come riserva." },
    choose: "Scegli i modelli", add: "Aggiungi", none: "Nessun modello scelto", now: "Adesso scrive con", house: "ordine di House of Venus", recalc: "Ricalcola", advanced: "Avanzato", saved: "Salvato", ok: "riuscite",
    live: "Dal vivo", archive: "Archivio", noLive: "In questo momento l'IA non sta lavorando.", notify: "Avvisami sul dispositivo", notifyOn: "Avvisi attivi", started: "L'IA ha iniziato a scrivere", search: "Cerca nei registri (modello, errore, numero…)",
    events: "Righe dei lavori", calls: "Chiamate all'IA", close: "Chiudi", open: "Apri il terminale", order: "Ordine", any: "Tutto", errOnly: "Solo errori",
    help: [
      ["Automatico", "Ogni report usa l'ordine dei modelli di House of Venus (Report HOV › Regole IA). Se un modello non risponde si passa al successivo."],
      ["Ottimizzato", "Guarda gli ultimi 30 giorni: prende i 4 modelli che hanno riuscito più spesso e più in fretta. Si calcola quando lo scegli o premi «Ricalcola»: non cambia da solo."],
      ["I miei modelli", "Solo i modelli che scegli. Se tutti falliscono, House of Venus prova il suo ordine (si può spegnere in Report HOV › Regole IA)."],
      ["I miei + ottimizzato", "Prima i tuoi, poi i migliori del periodo come riserva: il più sicuro quando vuoi un modello preciso."],
      ["Prima parola", "Se un modello non inizia a scrivere entro 25 secondi si passa al prossimo (Report HOV › Problemi › Regole di recupero › Tempi)."],
      ["Chiavi", "Le chiavi vengono da Supabase o da quelle incollate qui; per ogni servizio scegli tu da dove."],
      ["Terminale", "«Dal vivo» mostra cosa sta facendo l'IA adesso; tocca un lavoro per vedere il suo terminale. «Archivio» tiene tutte le righe e tutte le chiamate."],
    ],
  },
  en: {
    tabs: { home: "Start", reports: "Reports and models", keys: "Keys and services", terminal: "Terminal", help: "How it works" },
    aiOn: "AI on", aiOff: "AI off", genOn: "Reports on", genOff: "Reports off", running: "Jobs running", errors: "Errors in the last 24 hours", ready: "Services ready",
    go: { reports: "Choose the report models", keys: "Add a key", terminal: "Open the terminal", adv: "Advanced pages" },
    pickTitle: "Who writes each report", pickLead: "One choice per report. It is the same setting as the advanced pages: changing it here changes it there too.",
    pick: { auto: "Automatic", opt: "Optimized", custom: "My models", mix: "Mine + optimized" },
    pickH: { auto: "The House of Venus order (recommended).", opt: "The most reliable and fastest models of the last 30 days, worked out now.", custom: "Only the models you choose, in your order.", mix: "Yours first, then the best of the last 30 days as backup." },
    choose: "Choose the models", add: "Add", none: "No model chosen", now: "Now writes with", house: "house order", recalc: "Recalculate", advanced: "Advanced", saved: "Saved", ok: "succeeded",
    live: "Live", archive: "Archive", noLive: "The AI is not working right now.", notify: "Notify me on this device", notifyOn: "Notices on", started: "The AI started writing", search: "Search the logs (model, error, number…)",
    events: "Job lines", calls: "AI calls", close: "Close", open: "Open the terminal", order: "Order", any: "All", errOnly: "Errors only",
    help: [
      ["Automatic", "Every report uses the House of Venus model order (HOV reports › AI rules). A model that does not answer is skipped for the next."],
      ["Optimized", "Looks at the last 30 days: takes the 4 models that succeeded most often and fastest. Worked out when you pick it or press «Recalculate»: it does not change by itself."],
      ["My models", "Only the models you choose. If they all fail, House of Venus tries its order (can be switched off in HOV reports › AI rules)."],
      ["Mine + optimized", "Yours first, then the best of the period as backup: the safest when you want one model in particular."],
      ["First word", "A model that does not start writing in 25 seconds is skipped (HOV reports › Problems › Recovery rules › Timing)."],
      ["Keys", "Keys come from Supabase or from those pasted here; for each service you choose where from."],
      ["Terminal", "«Live» shows what the AI is doing now; tap a job to see its terminal. «Archive» keeps every line and every call."],
    ],
  },
  pl: {
    tabs: { home: "Start", reports: "Raporty i modele", keys: "Klucze i usługi", terminal: "Terminal", help: "Jak to działa" },
    aiOn: "AI włączone", aiOff: "AI wyłączone", genOn: "Raporty włączone", genOff: "Raporty wyłączone", running: "Zadania w toku", errors: "Błędy w ostatnich 24 godzinach", ready: "Gotowe usługi",
    go: { reports: "Wybierz modele raportów", keys: "Dodaj klucz", terminal: "Otwórz terminal", adv: "Strony zaawansowane" },
    pickTitle: "Kto pisze każdy raport", pickLead: "Jeden wybór na raport. To samo ustawienie co na stronach zaawansowanych: zmiana tutaj zmienia je także tam.",
    pick: { auto: "Automatycznie", opt: "Zoptymalizowany", custom: "Moje modele", mix: "Moje + zoptymalizowany" },
    pickH: { auto: "Kolejność House of Venus (zalecane).", opt: "Najbardziej niezawodne i szybkie modele z ostatnich 30 dni, liczone teraz.", custom: "Tylko modele, które wybierzesz, w twojej kolejności.", mix: "Najpierw twoje, potem najlepsze z ostatnich 30 dni jako zapas." },
    choose: "Wybierz modele", add: "Dodaj", none: "Nie wybrano modelu", now: "Teraz pisze z", house: "kolejność House of Venus", recalc: "Przelicz", advanced: "Zaawansowane", saved: "Zapisano", ok: "udanych",
    live: "Na żywo", archive: "Archiwum", noLive: "AI w tej chwili nie pracuje.", notify: "Powiadamiaj na tym urządzeniu", notifyOn: "Powiadomienia włączone", started: "AI zaczęło pisać", search: "Szukaj w dziennikach (model, błąd, numer…)",
    events: "Wiersze zadań", calls: "Wywołania AI", close: "Zamknij", open: "Otwórz terminal", order: "Zamówienie", any: "Wszystko", errOnly: "Tylko błędy",
    help: [
      ["Automatycznie", "Każdy raport używa kolejności modeli House of Venus (Raporty HOV › Zasady AI). Model, który nie odpowiada, jest pomijany."],
      ["Zoptymalizowany", "Patrzy na ostatnie 30 dni: bierze 4 modele, które najczęściej i najszybciej się udały. Liczony, gdy go wybierzesz lub naciśniesz «Przelicz»: sam się nie zmienia."],
      ["Moje modele", "Tylko modele, które wybierzesz. Jeśli wszystkie zawiodą, House of Venus próbuje swojej kolejności (do wyłączenia w Raporty HOV › Zasady AI)."],
      ["Moje + zoptymalizowany", "Najpierw twoje, potem najlepsze z okresu jako zapas: najbezpieczniej, gdy chcesz konkretny model."],
      ["Pierwsze słowo", "Model, który w 25 sekund nie zacznie pisać, jest pomijany (Raporty HOV › Problemy › Zasady odzyskiwania › Czasy)."],
      ["Klucze", "Klucze pochodzą z Supabase albo z wklejonych tutaj; dla każdej usługi wybierasz źródło."],
      ["Terminal", "«Na żywo» pokazuje, co AI robi teraz; dotknij zadania, by zobaczyć jego terminal. «Archiwum» trzyma wszystkie wiersze i wywołania."],
    ],
  },
};

const pct = (s: Stat) => Math.round((s.ok / Math.max(1, s.n)) * 100);
const fmt = (iso: string) => new Date(iso).toLocaleString([], { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function AiEasy({ gen, ai, startTab, startOrder }: { gen: GenSettings; ai: AiSettings; startTab?: string; startOrder?: string }) {
  const lc = useLocale();
  const L = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lg;
  const t = T[L];
  const toast = useToast();
  const sb = useMemo(() => supabaseBrowser(), []);
  const [tab, setTab] = useState<Tab>((["home", "reports", "keys", "terminal", "help"] as string[]).includes(startTab ?? "") ? (startTab as Tab) : startOrder ? "terminal" : "home");
  const [g, setG] = useState<GenSettings>(gen);
  const [prov, setProv] = useState<Record<string, AiProv> | null>(null);
  const [stats, setStats] = useState<Stat[]>([]);
  const [live, setLive] = useState<GenOrder[]>([]);
  const [errs, setErrs] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(startOrder ?? null);
  const [openOrder, setOpenOrder] = useState<GenOrder | null>(null);
  const [notify, setNotify] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    void aiProviders().then((r) => setProv("providers" in r && r.providers ? r.providers : {}));
    void modelStats().then(setStats).catch(() => {});
    void sb.from("vision_calls").select("id", { count: "exact", head: true }).eq("ok", false).gte("at", new Date(Date.now() - 86400_000).toISOString()).then(({ count }) => setErrs(count ?? 0));
    setNotify(typeof Notification !== "undefined" && Notification.permission === "granted");
  }, [sb]);

  // Live jobs, every 4 s: report orders being written (paid / generating / retry). A new one → a notice.
  useEffect(() => {
    let on = true;
    const read = async () => {
      const { data } = await sb.from("gen_orders").select("*").in("status", ["paid", "generating", "retry"]).order("updated_at", { ascending: false }).limit(20);
      if (!on) return;
      const rows = (data ?? []) as GenOrder[];
      setLive(rows);
      const ids = new Set(rows.map((r) => r.id));
      if (seen.current) {
        for (const r of rows) if (!seen.current.has(r.id)) {
          const title = `${t.started} · #${r.number} ${gl(g.products[r.product]?.title, L) || r.product}`;
          toast(title, "ok");
          if (typeof Notification !== "undefined" && Notification.permission === "granted") try { new Notification("House of Venus", { body: title }); } catch { /* no notices here */ }
        }
      }
      seen.current = ids;
    };
    void read();
    const id = window.setInterval(() => void read(), 4000);
    return () => { on = false; window.clearInterval(id); };
  }, [sb, g.products, L, t.started, toast]);

  // The order whose terminal is open (also one that is no longer running).
  useEffect(() => {
    if (!open) return setOpenOrder(null);
    const hit = live.find((o) => o.id === open);
    if (hit) return setOpenOrder(hit);
    void sb.from("gen_orders").select("*").eq("id", open).maybeSingle().then(({ data }) => setOpenOrder((data as GenOrder | null) ?? null));
  }, [open, live, sb]);

  const ready = prov ? AI_PROVIDERS.filter((p) => prov[p.k]?.ready).length : null;
  const saveGen = async (next: GenSettings) => {
    setG(next);
    const r = await setSetting("ai_gen", next);
    toast(r.ok ? t.saved : String(r.ok ? "" : r.error ?? "error"), r.ok ? "ok" : "error");
  };

  const TabBtn = ({ k }: { k: Tab }) => (
    <button type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-10 shrink-0 rounded-full border px-4 text-[13px] whitespace-nowrap", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#EDE8E0] dark:bg-[#EDE8E0] dark:text-[#17151A]" : "border-black/10 dark:border-white/15")}>
      {t.tabs[k]}{k === "terminal" && live.length > 0 && <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B08D57] px-1.5 text-[11px] text-white">{live.length}</span>}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Live strip: always on top when the AI is working. */}
      {live.length > 0 && tab !== "terminal" && (
        <button type="button" onClick={() => setTab("terminal")} className="flex w-full items-center gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#B08D57]/[0.07] px-4 py-3 text-left text-sm">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#B08D57] opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#B08D57]" /></span>
          <span className="flex-1">{t.running}: <b>{live.length}</b> · {live.slice(0, 3).map((o) => `#${o.number} ${o.cur_model ?? o.status}`).join(" · ")}</span>
          <span className="text-xs">{t.open} →</span>
        </button>
      )}
      <div role="tablist" className="hov-tabs flex gap-2 overflow-x-auto pb-1">{(["home", "reports", "keys", "terminal", "help"] as Tab[]).map((k) => <TabBtn key={k} k={k} />)}</div>

      {tab === "home" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label={ai.on ? t.aiOn : t.aiOff} value={ai.on ? "●" : "○"} good={ai.on} />
            <Stat label={g.on ? t.genOn : t.genOff} value={g.on ? "●" : "○"} good={g.on} />
            <Stat label={t.ready} value={ready == null ? "…" : `${ready}/${AI_PROVIDERS.length}`} good={!!ready} />
            <Stat label={t.running} value={String(live.length)} good onClick={() => setTab("terminal")} />
            <Stat label={t.errors} value={errs == null ? "…" : String(errs)} good={!errs} onClick={() => setTab("terminal")} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button type="button" className={btnPrimary} onClick={() => setTab("reports")}>{t.go.reports}</button>
            <button type="button" className={btnGhost} onClick={() => setTab("keys")}>{t.go.keys}</button>
            <button type="button" className={btnGhost} onClick={() => setTab("terminal")}>{t.go.terminal}</button>
            <a href={`/${lc}/admin/ai`} className={btnGhost}>{t.go.adv} →</a>
          </div>
          <Card title={t.tabs.help}><Help t={t} /></Card>
        </>
      )}

      {tab === "reports" && <Reports g={g} stats={stats} t={t} L={L} save={saveGen} houseChain={ai.models.write ?? []} />}

      {tab === "keys" && (
        <>
          <Card title={t.ready}>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {AI_PROVIDERS.map((p) => {
                const ok = prov?.[p.k]?.ready;
                return (
                  <li key={p.k} className="flex items-center gap-2 rounded-lg bg-black/[0.03] px-3 py-2 text-sm dark:bg-white/5">
                    <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", prov == null ? "bg-black/20" : ok ? "bg-emerald-500" : "bg-black/20 dark:bg-white/20")} />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <a href={p.site} target="_blank" rel="noreferrer" className="text-xs text-[#8A6A33] hover:underline">↗</a>
                  </li>
                );
              })}
            </ul>
          </Card>
          <AiKeysCard ai={ai} />
        </>
      )}

      {tab === "terminal" && <Terminal sb={sb} live={live} g={g} t={t} L={L} open={open} setOpen={setOpen} openOrder={openOrder} notify={notify} setNotify={setNotify} />}

      {tab === "help" && <Card title={t.tabs.help}><Help t={t} /></Card>}
    </div>
  );
}

function Stat({ label, value, good, onClick }: { label: string; value: string; good?: boolean; onClick?: () => void }) {
  const C = onClick ? "button" : "div";
  return (
    <C {...(onClick ? { type: "button" as const, onClick } : {})} className="flex flex-col items-start rounded-2xl border border-black/10 bg-white p-4 text-left dark:border-white/10 dark:bg-[#17151A]">
      <span className={cn("font-display text-3xl leading-none", good ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>{value}</span>
      <span className="mt-2 text-xs text-black/60 dark:text-white/60">{label}</span>
    </C>
  );
}

function Help({ t }: { t: (typeof T)[Lg] }) {
  return (
    <dl className="grid gap-4 md:grid-cols-2">
      {t.help.map(([k, v]) => (
        <div key={k}><dt className="text-sm font-semibold">{k}</dt><dd className="mt-1 text-sm leading-relaxed text-black/65 dark:text-white/65">{v}</dd></div>
      ))}
    </dl>
  );
}

/** One plain choice per report, written into the same settings as the advanced pages. */
function Reports({ g, stats, t, L, save, houseChain }: { g: GenSettings; stats: Stat[]; t: (typeof T)[Lg]; L: Lg; save: (n: GenSettings) => Promise<void>; houseChain: string[] }) {
  const [edit, setEdit] = useState<string | null>(null);
  const [addM, setAddM] = useState("");
  const keys = Object.keys(g.products);
  // Models to pick from: those used lately (with how they went) and the house chain.
  const pool = useMemo(() => [...new Set([...stats.sort((a, b) => pct(b) - pct(a)).map((s) => s.m), ...houseChain])], [stats, houseChain]);
  const statOf = (m: string) => stats.find((s) => s.m === m);
  const modeOf = (k: string): Pick => g.simple?.[k] ?? (g.products[k]?.policy?.models?.length ? "custom" : "auto");
  const own = (k: string) => (g.products[k]?.policy?.models ?? []) as string[];
  const write = async (k: string, mode: Pick, models: string[]) => {
    const p = g.products[k]!;
    const next: GenSettings = { ...g, simple: { ...(g.simple ?? {}), [k]: mode }, products: { ...g.products, [k]: { ...p, policy: { ...(p.policy ?? {}), models } } } };
    await save(next);
  };
  const setMode = async (k: string, mode: Pick) => {
    // The models you chose before (when coming from «My models» or «Mine + optimized»).
    const mine = modeOf(k) === "custom" || modeOf(k) === "mix" ? own(k) : [];
    if (mode === "auto") return write(k, mode, []);
    const best = await optimizedModels(4);
    if (mode === "opt") return write(k, mode, best);
    if (mode === "custom") { setEdit(k); return write(k, mode, mine.length ? mine : best.slice(0, 1)); }
    return write(k, mode, [...new Set([...(mine.length ? mine : []), ...best])]);
  };
  return (
    <Card title={t.pickTitle}>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.pickLead}</p>
      <ul className="space-y-3">
        {keys.map((k) => {
          const p = g.products[k]!;
          const mode = modeOf(k);
          const list = own(k);
          return (
            <li key={k} className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <p className="mr-auto font-medium">{gl(p.title, L) || k}</p>
                <span className="flex flex-wrap gap-1.5">
                  {(["auto", "opt", "custom", "mix"] as Pick[]).map((m) => (
                    <button key={m} type="button" title={t.pickH[m]} aria-pressed={mode === m} onClick={() => void setMode(k, m)} className={cn("h-9 rounded-full border px-3 text-xs", mode === m ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{t.pick[m]}</button>
                  ))}
                </span>
              </div>
              <p className="mt-2 text-xs text-black/55 dark:text-white/55">{t.pickH[mode]}</p>
              <p className="mt-2 text-xs">
                <span className="text-black/50 dark:text-white/50">{t.now}: </span>
                {mode === "auto" || !list.length ? <span className="font-mono">{t.house}{houseChain.length ? ` (${houseChain.slice(0, 3).join(", ")}${houseChain.length > 3 ? "…" : ""})` : ""}</span> : list.map((m, i) => {
                  const s = statOf(m);
                  return (
                    <span key={m} className="mr-1.5 mb-1 inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2 py-0.5 font-mono dark:bg-white/10">
                      {i + 1}. {m}{s && <span className={cn("text-[10px]", pct(s) >= 70 ? "text-emerald-700 dark:text-emerald-300" : pct(s) >= 35 ? "text-amber-700" : "text-red-600")}>{pct(s)}%</span>}
                      {(mode === "custom" || mode === "mix") && edit === k && <button type="button" aria-label="×" onClick={() => void write(k, mode, list.filter((x) => x !== m))} className="ml-0.5 opacity-60 hover:opacity-100">×</button>}
                    </span>
                  );
                })}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(mode === "opt" || mode === "mix") && <button type="button" className={cn(btnGhost, "h-8 px-3 text-xs")} onClick={() => void setMode(k, mode)}>{t.recalc}</button>}
                {(mode === "custom" || mode === "mix") && <button type="button" className={cn(btnGhost, "h-8 px-3 text-xs")} onClick={() => setEdit(edit === k ? null : k)}>{t.choose}</button>}
                <a href={`/${L}/admin/reports?tab=products`} className={cn(btnGhost, "h-8 px-3 text-xs")}>{t.advanced} →</a>
              </div>
              {edit === k && (mode === "custom" || mode === "mix") && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <select value={addM} onChange={(e) => setAddM(e.target.value)} className={cn(inputClass, "max-w-md")}>
                    <option value="">—</option>
                    {pool.filter((m) => !list.includes(m)).map((m) => { const s = statOf(m); return <option key={m} value={m}>{m}{s ? ` · ${pct(s)}% ${t.ok} (${s.n})` : ""}</option>; })}
                  </select>
                  <button type="button" className={btnPrimary} disabled={!addM} onClick={() => { void write(k, mode, [...list, addM]); setAddM(""); }}>{t.add}</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** LIVE: the jobs running now (tap = its terminal). ARCHIVE: every job line and every AI call, searchable. */
function Terminal({ sb, live, g, t, L, open, setOpen, openOrder, notify, setNotify }: { sb: ReturnType<typeof supabaseBrowser>; live: GenOrder[]; g: GenSettings; t: (typeof T)[Lg]; L: Lg; open: string | null; setOpen: (id: string | null) => void; openOrder: GenOrder | null; notify: boolean; setNotify: (v: boolean) => void }) {
  const [view, setView] = useState<"live" | "archive">("live");
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"any" | "err">("any");
  const [evs, setEvs] = useState<Ev[]>([]);
  const [calls, setCalls] = useState<Call[]>([]);
  const loadArchive = useCallback(async () => {
    const s = q.trim().replace(/[%_,()]/g, " ");
    let e = sb.from("gen_events").select("id, at, order_id, job, level, step, model, ms, msg").order("at", { ascending: false }).limit(150);
    let c = sb.from("vision_calls").select("id, at, kind, model, ok, ms, error").order("at", { ascending: false }).limit(150);
    if (s) { e = e.or(`msg.ilike.%${s}%,model.ilike.%${s}%,step.ilike.%${s}%,job.ilike.%${s}%`); c = c.or(`error.ilike.%${s}%,model.ilike.%${s}%,kind.ilike.%${s}%`); }
    if (only === "err") { e = e.in("level", ["error", "warn"]); c = c.eq("ok", false); }
    const [a, b] = await Promise.all([e, c]);
    setEvs((a.data ?? []) as Ev[]);
    setCalls((b.data ?? []) as Call[]);
  }, [sb, q, only]);
  useEffect(() => { if (view === "archive") { const id = window.setTimeout(() => void loadArchive(), 300); return () => window.clearTimeout(id); } }, [view, loadArchive]);
  const ask = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setNotify(p === "granted");
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["live", "archive"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("h-10 rounded-full border px-4 text-sm", view === v ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>
            {v === "live" ? `● ${t.live}` : t.archive}
          </button>
        ))}
        <button type="button" onClick={() => void ask()} className={cn(btnGhost, "ml-auto h-9 px-3 text-xs")}>{notify ? `✓ ${t.notifyOn}` : t.notify}</button>
      </div>

      {view === "live" && (
        <Card title={`${t.live} · ${live.length}`}>
          {!live.length && <p className="text-sm text-black/55 dark:text-white/55">{t.noLive}</p>}
          <ul className="space-y-2">
            {live.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => setOpen(open === o.id ? null : o.id)} className={cn("flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2.5 text-left text-sm", open === o.id ? "border-[#B08D57] bg-[#B08D57]/[0.06]" : "border-black/10 dark:border-white/10")}>
                  <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#B08D57] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#B08D57]" /></span>
                  <span className="font-mono">#{o.number}</span>
                  <span className="min-w-0 truncate">{gl(g.products[o.product]?.title, L) || o.product}</span>
                  <span className="min-w-0 truncate font-mono text-[11px] text-black/55 dark:text-white/55">{o.cur_model ? `${(o.chain_pos ?? 0) + 1}. ${o.cur_model}` : o.status}</span>
                  <span className="ml-auto text-[11px] text-black/45 dark:text-white/45">{fmt(o.updated_at ?? o.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {open && openOrder && (
        <Card title={`${t.order} #${openOrder.number}`} action={<button type="button" className={btnGhost} onClick={() => setOpen(null)}>{t.close}</button>}>
          <OrderDetail o={openOrder} g={g} reload={() => {}} />
        </Card>
      )}

      {view === "archive" && (
        <>
          <div className="flex flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className={cn(inputClass, "max-w-lg flex-1")} />
            {(["any", "err"] as const).map((k) => <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={cn("h-10 rounded-full border px-4 text-xs", only === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#EDE8E0] dark:bg-[#EDE8E0] dark:text-[#17151A]" : "border-black/10 dark:border-white/15")}>{k === "any" ? t.any : t.errOnly}</button>)}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card title={`${t.events} · ${evs.length}`}>
              <ul className="max-h-[60vh] space-y-1 overflow-y-auto font-mono text-[11px]">
                {evs.map((e) => (
                  <li key={e.id}>
                    <button type="button" disabled={!e.order_id} onClick={() => e.order_id && setOpen(e.order_id)} className={cn("w-full rounded px-2 py-1 text-left hover:bg-black/[0.04] dark:hover:bg-white/5", e.level === "error" ? "text-red-700 dark:text-red-300" : e.level === "warn" ? "text-amber-800 dark:text-amber-300" : e.level === "ok" ? "text-emerald-700 dark:text-emerald-300" : "")}>
                      <span className="opacity-60">{fmt(e.at)}</span> {e.job} · {e.step}{e.model ? ` · ${e.model}` : ""}{e.ms ? ` · ${Math.round(e.ms / 1000)} s` : ""}{e.msg ? ` — ${e.msg}` : ""}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title={`${t.calls} · ${calls.length}`}>
              <ul className="max-h-[60vh] space-y-1 overflow-y-auto font-mono text-[11px]">
                {calls.map((c) => (
                  <li key={c.id} className={cn("rounded px-2 py-1", c.ok ? "" : "text-red-700 dark:text-red-300")}>
                    <span className="opacity-60">{fmt(c.at)}</span> {c.ok ? "✓" : "✕"} {c.kind} · {c.model ?? "—"}{c.ms ? ` · ${Math.round(c.ms / 1000)} s` : ""}{c.error ? ` — ${c.error}` : ""}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
