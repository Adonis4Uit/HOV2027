"use client";
/**
 * Admin › AI › Generators › Rules: how the AI writes (models and their order, free or paid, exclusions, style,
 * length, language check, cleaning, what it may know). The same editor serves the house policy and, with `own`,
 * the changes of one product (empty = like the house).
 */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { aiModels } from "@/lib/ai-client";
import { AI_PROVIDERS } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { GEN_POLICY_DEFAULT, type GenCost, type GenKnow, type GenLevel, type GenMode, type GenPolicy, type GenTone } from "@/lib/gen-policy";
import { btnGhost, inputClass, labelClass, textareaClass } from "./ui";

type Lang = "pl" | "en" | "it";
const TX = {
  pl: {
    how: "Jak wybierać modele", mode_ladder: "Drabinka: po kolei, aż któryś napisze", mode_single: "Tylko jeden model", mode_pick: "Pierwsze N z listy", mode_random: "N w losowej kolejności",
    n: "Ile modeli (N)", models: "Modele (po kolei; puste = modele produktu, potem łańcuch «write»)", exclude: "Nigdy nie używaj (model albo cały dostawca)", add: "Dodaj", cost: "Koszt",
    cost_any: "Wszystkie", cost_free: "Tylko darmowe", cost_freeFirst: "Najpierw darmowe", cost_paid: "Tylko płatne", fallback: "Gdy wszystkie zawiodą, spróbuj łańcuch domu",
    quality: "Jakość tekstu", langCheck: "Sprawdzaj język (tytuły i tekst w jednym języku; tłumacz albo kolejny model)", clean: "Czyść tekst (bez #, **, emoji, zbędnych zdań, pustych sekcji)",
    style: "Styl", tone: "Ton", tone_house: "Jak dom (domyślny)", tone_warm: "Ciepły", tone_elegant: "Elegancki", tone_poetic: "Poetycki", tone_plain: "Prosty", tone_direct: "Konkretny", tone_playful: "Lekki",
    level: "Poziom", level_simple: "Dla początkujących", level_standard: "Standard", level_expert: "Dla znawców", length: "Długość (% zakresu słów)", avoid: "Czego unikać (jedno w linii)", extra: "Dodatkowe zasady dla AI",
    know: "Co AI może wiedzieć", k_name: "Imię i nazwisko", k_birth: "Daty i godziny urodzenia", k_place: "Miejsca (miasto, kraj)", k_gift: "Dane prezentu (od kogo, dla kogo, wiadomość)", k_house: "Wiedza o House of Venus", k_shop: "Sklep i produkty",
    own: "Puste = jak dom", reset: "Domyślne", chain: "Pokaż kolejność modeli", free: "darmowy", sub: "abonament", paid: "płatny",
  },
  en: {
    how: "How to choose the models", mode_ladder: "Ladder: in order, until one writes", mode_single: "Only one model", mode_pick: "The first N of the list", mode_random: "N in a random order",
    n: "How many models (N)", models: "Models (in order; empty = the product's models, then the «write» chain)", exclude: "Never use (a model or a whole provider)", add: "Add", cost: "Cost",
    cost_any: "All", cost_free: "Free only", cost_freeFirst: "Free first", cost_paid: "Paid only", fallback: "When all fail, try the house chain",
    quality: "Text quality", langCheck: "Check the language (titles and text in one language; translate or next model)", clean: "Clean the text (no #, **, emojis, chatty lines, empty sections)",
    style: "Style", tone: "Tone", tone_house: "Like the house (default)", tone_warm: "Warm", tone_elegant: "Elegant", tone_poetic: "Poetic", tone_plain: "Plain", tone_direct: "Direct", tone_playful: "Light",
    level: "Level", level_simple: "For beginners", level_standard: "Standard", level_expert: "For experts", length: "Length (% of the word range)", avoid: "What to avoid (one per line)", extra: "More rules for the AI",
    know: "What the AI may know", k_name: "First and last name", k_birth: "Birth dates and times", k_place: "Places (city, country)", k_gift: "Gift data (from, for, message)", k_house: "Knowledge of House of Venus", k_shop: "Shop and products",
    own: "Empty = like the house", reset: "Defaults", chain: "Show the model order", free: "free", sub: "subscription", paid: "paid",
  },
  it: {
    how: "Come scegliere i modelli", mode_ladder: "Scaletta: in ordine, finché uno scrive", mode_single: "Un solo modello", mode_pick: "I primi N della lista", mode_random: "N in ordine casuale",
    n: "Quanti modelli (N)", models: "Modelli (in ordine; vuoto = i modelli del prodotto, poi la catena «write»)", exclude: "Non usare mai (un modello o un intero fornitore)", add: "Aggiungi", cost: "Costo",
    cost_any: "Tutti", cost_free: "Solo gratuiti", cost_freeFirst: "Prima i gratuiti", cost_paid: "Solo a pagamento", fallback: "Se falliscono tutti, prova la catena della casa",
    quality: "Qualità del testo", langCheck: "Controlla la lingua (titoli e testo in una sola lingua; traduce o prova il modello dopo)", clean: "Pulisci il testo (niente #, **, emoji, frasi inutili, sezioni vuote)",
    style: "Stile", tone: "Tono", tone_house: "Come la casa (predefinito)", tone_warm: "Caldo", tone_elegant: "Elegante", tone_poetic: "Poetico", tone_plain: "Semplice", tone_direct: "Concreto", tone_playful: "Leggero",
    level: "Livello", level_simple: "Per principianti", level_standard: "Standard", level_expert: "Per esperti", length: "Lunghezza (% delle parole)", avoid: "Cosa evitare (uno per riga)", extra: "Regole in più per l'IA",
    know: "Cosa può sapere l'IA", k_name: "Nome e cognome", k_birth: "Date e ore di nascita", k_place: "Luoghi (città, paese)", k_gift: "Dati del regalo (da chi, per chi, messaggio)", k_house: "Conoscenza di House of Venus", k_shop: "Negozio e prodotti",
    own: "Vuoto = come la casa", reset: "Predefinito", chain: "Mostra l'ordine dei modelli", free: "gratis", sub: "abbonamento", paid: "a pagamento",
  },
} as const;
type T = Record<keyof typeof TX.en, string>;
const tx = (l: Lang): T => TX[l];

const MODES: GenMode[] = ["ladder", "single", "pick", "random"];
const COSTS: GenCost[] = ["any", "free", "freeFirst", "paid"];
const TONES: GenTone[] = ["house", "warm", "elegant", "poetic", "plain", "direct", "playful"];
const LEVELS: GenLevel[] = ["simple", "standard", "expert"];
const KNOW: (keyof GenKnow)[] = ["name", "birth", "place", "gift", "house", "shop"];

function Sw({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
      </span>
      <input type="checkbox" className="sr-only" checked={on} onChange={(e) => set(e.target.checked)} />
      <span className="min-w-0">{label}</span>
    </label>
  );
}

export const HX = {
  it: { search: "Cerca", pick: "Scegli un modello", find: "Cerca il modello…", none: "Nessun modello trovato (serve la chiave del servizio).", loading: "Carico i modelli…", close: "Chiudi", house: "Come la casa", houseNow: "Adesso la casa usa", info: "Le regole della casa", change: "Cambia le regole della casa", useHere: "Usa quest'ordine solo per questo prodotto", empty: "vuoto", chainHint: "Poi puoi spostare (↑) o togliere (×) i modelli qui sopra in «Modelli»." },
  en: { search: "Search", pick: "Choose a model", find: "Search the model…", none: "No model found (the service needs its key).", loading: "Loading the models…", close: "Close", house: "Like the house", houseNow: "The house now uses", info: "The house rules", change: "Change the house rules", useHere: "Use this order for this product only", empty: "empty", chainHint: "Then move (↑) or remove (×) the models above in «Models»." },
  pl: { search: "Szukaj", pick: "Wybierz model", find: "Szukaj modelu…", none: "Nie znaleziono modeli (usługa potrzebuje klucza).", loading: "Wczytuję modele…", close: "Zamknij", house: "Jak w domu", houseNow: "Dom używa teraz", info: "Zasady domu", change: "Zmień zasady domu", useHere: "Użyj tej kolejności tylko dla tego produktu", empty: "puste", chainHint: "Potem przesuń (↑) lub usuń (×) modele powyżej w «Modele»." },
} as const;
export type HXT = (typeof HX)[keyof typeof HX];

/** Pop-up to search a model among those of the chosen service. */
export function ModelPicker({ prov0, onPick, onClose, x }: { prov0: string; onPick: (m: string) => void; onClose: () => void; x: HXT }) {
  const [prov, setProv] = useState(prov0);
  const [opts, setOpts] = useState<string[] | null>(null);
  const [q, setQ] = useState("");
  const load = async (pv: string) => { setOpts(null); const r = await aiModels(pv); setOpts(r.ok ? (r.models ?? []) : []); };
  useEffect(() => { void load(prov0); }, [prov0]);
  const list = (opts ?? []).filter((m) => m.toLowerCase().includes(q.toLowerCase())).slice(0, 300);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-2xl dark:bg-[#17151A]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold">{x.pick}</p><button type="button" className="h-9 rounded-full border border-black/10 px-3 text-xs dark:border-white/15" onClick={onClose}>{x.close}</button></div>
        <div className="mt-3 grid gap-2 sm:grid-cols-[150px_1fr]">
          <select className={inputClass} value={prov} onChange={(e) => { setProv(e.target.value); void load(e.target.value); }}>{AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}</select>
          <input autoFocus className={inputClass} placeholder={x.find} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <ul className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {opts === null && <li className="py-6 text-center text-xs opacity-60">{x.loading}</li>}
          {opts !== null && !list.length && <li className="py-6 text-center text-xs opacity-60">{x.none}</li>}
          {list.map((m) => <li key={m}><button type="button" className="w-full truncate rounded-lg border border-black/10 px-3 py-2.5 text-left font-mono text-xs hover:border-[#B08D57] dark:border-white/10" onClick={() => { onPick(`${prov}:${m}`); onClose(); }}>{m}</button></li>)}
        </ul>
      </div>
    </div>
  );
}

function ModelList({ label, list, set, t, x }: { label: string; list: string[]; set: (v: string[]) => void; t: T; x: HXT }) {
  const [prov, setProv] = useState<string>(AI_PROVIDERS[0]?.k ?? "nano");
  const [pick, setPick] = useState(false);
  const [opts, setOpts] = useState<string[]>([]);
  const [v, setV] = useState("");
  const id = `gp-${label.length}-${list.length}`;
  return (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="space-y-1.5">
        {list.map((m, i) => (
          <div key={m + i} className="flex items-center gap-1.5">
            <span className="w-6 shrink-0 text-right font-mono text-[11px] text-black/50 dark:text-white/50">{i + 1}</span>
            <code className="min-w-0 flex-1 truncate rounded border border-black/10 px-2 py-1.5 text-xs dark:border-white/10">{m}</code>
            <button type="button" aria-label="up" disabled={!i} className="h-8 w-8 shrink-0 rounded border border-black/10 disabled:opacity-30 dark:border-white/10" onClick={() => { const a = [...list]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; set(a); }}>↑</button>
            <button type="button" aria-label="remove" className="h-8 w-8 shrink-0 rounded border border-black/10 text-red-600 dark:border-white/10" onClick={() => set(list.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
      </div>
      {pick && <ModelPicker prov0={prov} x={x} onClose={() => setPick(false)} onPick={(m) => { if (!list.includes(m)) set([...list, m]); }} />}
      <div className="mt-2 grid gap-2 sm:grid-cols-[150px_1fr_auto_auto]">
        <select className={inputClass} value={prov} onChange={async (e) => { setProv(e.target.value); setOpts([]); const r = await aiModels(e.target.value); setOpts(r.ok ? (r.models ?? []) : []); }}>
          {AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}
        </select>
        <input className={inputClass} list={id} placeholder="provider:model / provider" value={v} onChange={(e) => setV(e.target.value)} onFocus={async () => { if (!opts.length) { const r = await aiModels(prov); setOpts(r.ok ? (r.models ?? []) : []); } }} />
        <button type="button" className={btnGhost} disabled={!v.trim()} onClick={() => { const m = v.includes(":") || AI_PROVIDERS.some((p) => p.k === v.trim()) ? v.trim() : `${prov}:${v.trim()}`; if (!list.includes(m)) set([...list, m]); setV(""); }}>+ {t.add}</button>
        <button type="button" className={btnGhost} onClick={() => setPick(true)}>⌕ {x.search}</button>
        <datalist id={id}>{opts.slice(0, 400).map((m) => <option key={m} value={`${prov}:${m}`} />)}</datalist>
      </div>
    </div>
  );
}

export function GenPolicyEditor({ value, set, own = false, onChain, house, onHouse }: { value: Partial<GenPolicy>; set: (v: Partial<GenPolicy>) => void; own?: boolean; onChain?: () => Promise<{ m: string; billing: string }[] | null>; house?: Partial<GenPolicy>; onHouse?: () => void }) {
  const lc = useLocale();
  const t = tx((["pl", "en", "it"].includes(lc) ? lc : "en") as Lang);
  const tk = (k: string) => (t as Record<string, string | undefined>)[k] ?? k;
  const d = GEN_POLICY_DEFAULT;
  const get = <K extends keyof GenPolicy>(k: K): GenPolicy[K] => (value[k] ?? d[k]) as GenPolicy[K];
  const put = (patch: Partial<GenPolicy>) => set({ ...value, ...patch });
  const know = { ...d.know, ...(value.know ?? {}) };
  const [chain, setChain] = useState<{ m: string; billing: string }[] | null>(null);
  const x = HX[(["pl", "en", "it"].includes(lc) ? lc : "en") as keyof typeof HX];
  const [info, setInfo] = useState(false);
  const hv = <K extends keyof GenPolicy>(k: K): GenPolicy[K] => ((house ?? {})[k] ?? d[k]) as GenPolicy[K];
  const hText = (k: keyof GenPolicy): string => { const v = hv(k); if (Array.isArray(v)) return v.length ? v.join(", ") : x.empty; if (typeof v === "boolean") return v ? "✓" : "—"; if (typeof v === "object" && v) return ""; return v === "" || v == null ? x.empty : tk(`${k}_${String(v)}`) === `${k}_${String(v)}` ? String(v) : tk(`${k}_${String(v)}`); };
  const hint = (k: keyof GenPolicy) => own && (
    <button type="button" onClick={() => setInfo(true)} className="mt-1 flex max-w-full items-center gap-1.5 text-left text-[11px] text-black/55 underline-offset-2 hover:underline dark:text-white/55">
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[9px]">i</span>
      <span className="min-w-0 truncate">{x.house}: {hText(k)}</span>
    </button>
  );
  const sel = (k: "mode" | "cost" | "tone" | "level", xs: readonly string[], label: string) => (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      <select className={inputClass} value={String(value[k] ?? (own ? "" : d[k]))} onChange={(e) => { const nv = { ...value } as Record<string, unknown>; if (e.target.value === "") delete nv[k]; else nv[k] = e.target.value; set(nv as Partial<GenPolicy>); }}>
        {own && <option value="">— {t.own}</option>}
        {xs.map((o) => <option key={o} value={o}>{tk(`${k}_${o}`)}</option>)}
      </select>
      {hint(k)}
    </label>
  );
  const HK: (keyof GenPolicy)[] = ["mode", "n", "cost", "models", "exclude", "fallback", "tone", "level", "avoid", "extra"];
  return (
    <div className="space-y-6">
      {info && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={() => setInfo(false)}>
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl dark:bg-[#17151A]" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-semibold">{x.info}</p>
            <p className="mt-1 text-xs text-black/55 dark:text-white/55">{x.houseNow}:</p>
            <dl className="mt-3 space-y-2 text-xs">
              {HK.map((k) => <div key={k} className="grid grid-cols-[110px_1fr] gap-2 border-b border-black/5 pb-2 dark:border-white/10"><dt className="text-black/55 dark:text-white/55">{k === "mode" ? t.how : tk(k)}</dt><dd className="min-w-0 break-words">{hText(k) || "—"}</dd></div>)}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {onHouse && <button type="button" className="rounded-full bg-[#17151A] px-4 py-2 text-xs text-white dark:bg-[#C6A15B] dark:text-black" onClick={() => { setInfo(false); onHouse(); }}>{x.change}</button>}
              <button type="button" className={btnGhost} onClick={() => setInfo(false)}>{x.close}</button>
            </div>
          </div>
        </div>
      )}
      <section className="space-y-3">
        <h3 className="text-[11px] tracking-[0.2em] text-[#B08D57] uppercase">{t.how}</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {sel("mode", MODES, t.how)}
          <label className="block"><span className={labelClass}>{t.n}</span><input type="number" min={1} max={10} className={inputClass} value={get("n")} onChange={(e) => put({ n: Number(e.target.value) })} /></label>
          {sel("cost", COSTS, t.cost)}
        </div>
        <ModelList label={t.models} list={value.models ?? []} set={(models) => put({ models })} t={t} x={x} />
        <ModelList label={t.exclude} list={value.exclude ?? []} set={(exclude) => put({ exclude })} t={t} x={x} />
        <Sw on={get("fallback")} set={(fallback) => put({ fallback })} label={t.fallback} />
        {onChain && (
          <div>
            <button type="button" className={btnGhost} onClick={async () => setChain(await onChain())}>{t.chain}</button>
            {chain && (
              <ol className="mt-2 space-y-1 text-xs">
                {chain.map((c, i) => (
                  <li key={c.m} className="flex items-center gap-2"><span className="w-5 text-right font-mono opacity-60">{i + 1}</span><code className="min-w-0 truncate">{c.m}</code><span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] uppercase", c.billing === "paid" ? "bg-red-500/10 text-red-700 dark:text-red-300" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300")}>{tk(c.billing)}</span></li>
                ))}
                {!chain.length && <li className="text-red-600">—</li>}
              </ol>
            )}
            {chain && chain.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={btnGhost} onClick={() => put({ models: chain.map((c) => c.m) })}>{x.useHere}</button>
                {own && onHouse && <button type="button" className={btnGhost} onClick={onHouse}>{x.change}</button>}
                <p className="w-full text-[11px] text-black/55 dark:text-white/55">{x.chainHint}</p>
              </div>
            )}
          </div>
        )}
      </section>
      <section className="space-y-2">
        <h3 className="text-[11px] tracking-[0.2em] text-[#B08D57] uppercase">{t.quality}</h3>
        <Sw on={get("langCheck")} set={(langCheck) => put({ langCheck })} label={t.langCheck} />
        <Sw on={get("clean")} set={(clean) => put({ clean })} label={t.clean} />
      </section>
      <section className="space-y-3">
        <h3 className="text-[11px] tracking-[0.2em] text-[#B08D57] uppercase">{t.style}</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {sel("tone", TONES, t.tone)}
          {sel("level", LEVELS, t.level)}
          <label className="block"><span className={labelClass}>{t.length}: {get("length")}%</span><input type="range" min={50} max={150} step={5} className="w-full accent-[#B08D57]" value={get("length")} onChange={(e) => put({ length: Number(e.target.value) })} /></label>
        </div>
        <label className="block"><span className={labelClass}>{t.avoid}</span><textarea rows={3} className={textareaClass} value={value.avoid ?? ""} placeholder={own ? t.own : ""} onChange={(e) => put({ avoid: e.target.value })} />{hint("avoid")}</label>
        <label className="block"><span className={labelClass}>{t.extra}</span><textarea rows={3} className={textareaClass} value={value.extra ?? ""} placeholder={own ? t.own : ""} onChange={(e) => put({ extra: e.target.value })} />{hint("extra")}</label>
      </section>
      <section className="space-y-1">
        <h3 className="text-[11px] tracking-[0.2em] text-[#B08D57] uppercase">{t.know}</h3>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {KNOW.map((k) => <Sw key={k} on={know[k]} set={(on) => put({ know: { ...know, [k]: on } })} label={tk(`k_${k}`)} />)}
        </div>
      </section>
      <button type="button" className={btnGhost} onClick={() => set(own ? {} : { ...GEN_POLICY_DEFAULT })}>{t.reset}</button>
    </div>
  );
}
