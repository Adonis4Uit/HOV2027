"use client";
/**
 * Admin › AI › Generators › Rules: how the AI writes (models and their order, free or paid, exclusions, style,
 * length, language check, cleaning, what it may know). The same editor serves the house policy and, with `own`,
 * the changes of one product (empty = like the house).
 */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { aiModels, aiPing } from "@/lib/ai-client";
import { AI_PROVIDERS } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { GEN_POLICY_DEFAULT, fixModel, type GenCost, type GenKnow, type GenLevel, type GenMode, type GenPolicy, type GenTone, type ModelOpts } from "@/lib/gen-policy";
import { supabaseBrowser } from "@/lib/supabase/client";
import { openModelCard } from "@/components/aistudio/ModelCard";
import { modelBill, useBill } from "@/lib/ai-bill";
import { btnGhost, inputClass, labelClass, textareaClass } from "./ui";
import { NumInput } from "@/components/ui/NumInput";

type Lang = "pl" | "en" | "it";
const TX = {
  pl: {
    how: "Jak wybierać modele", mode_ladder: "Drabinka: po kolei, aż któryś napisze", mode_single: "Tylko jeden model", mode_pick: "Pierwsze N z listy", mode_random: "N w losowej kolejności",
    n: "Ile modeli (N)", models: "Modele (po kolei; puste = modele produktu, potem łańcuch «write»)", exclude: "Nigdy nie używaj (model albo cały dostawca)", add: "Dodaj", cost: "Koszt",
    cost_any: "Wszystkie", cost_free: "Tylko darmowe", cost_freeFirst: "Najpierw darmowe", cost_paid: "Tylko płatne", fallback: "Gdy wszystkie zawiodą, spróbuj łańcuch House of Venus", priority: "Zawsze najpierw darmowe, potem abonament, potem płatne za użycie",
    quality: "Jakość tekstu", langCheck: "Sprawdzaj język (tytuły i tekst w jednym języku; tłumacz albo kolejny model)", clean: "Czyść tekst (bez #, **, emoji, zbędnych zdań, pustych sekcji)",
    style: "Styl", tone: "Ton", tone_house: "Jak dom (domyślny)", tone_warm: "Ciepły", tone_elegant: "Elegancki", tone_poetic: "Poetycki", tone_plain: "Prosty", tone_direct: "Konkretny", tone_playful: "Lekki",
    level: "Poziom", level_simple: "Dla początkujących", level_standard: "Standard", level_expert: "Dla znawców", length: "Długość (% zakresu słów)", avoid: "Czego unikać (jedno w linii)", extra: "Dodatkowe zasady dla AI",
    know: "Co AI może wiedzieć", k_name: "Imię i nazwisko", k_birth: "Daty i godziny urodzenia", k_place: "Miejsca (miasto, kraj)", k_gift: "Dane prezentu (od kogo, dla kogo, wiadomość)", k_house: "Wiedza o House of Venus", k_shop: "Sklep i produkty",
    own: "Puste = jak dom", reset: "Domyślne", chain: "Pokaż kolejność modeli", free: "darmowy", sub: "abonament", paid: "płatny",
  },
  en: {
    how: "How to choose the models", mode_ladder: "Ladder: in order, until one writes", mode_single: "Only one model", mode_pick: "The first N of the list", mode_random: "N in a random order",
    n: "How many models (N)", models: "Models (in order; empty = the product's models, then the «write» chain)", exclude: "Never use (a model or a whole provider)", add: "Add", cost: "Cost",
    cost_any: "All", cost_free: "Free only", cost_freeFirst: "Free first", cost_paid: "Paid only", fallback: "When all fail, try the House of Venus chain", priority: "Always free first, then subscription, then pay per use",
    quality: "Text quality", langCheck: "Check the language (titles and text in one language; translate or next model)", clean: "Clean the text (no #, **, emojis, chatty lines, empty sections)",
    style: "Style", tone: "Tone", tone_house: "Like House of Venus (default)", tone_warm: "Warm", tone_elegant: "Elegant", tone_poetic: "Poetic", tone_plain: "Plain", tone_direct: "Direct", tone_playful: "Light",
    level: "Level", level_simple: "For beginners", level_standard: "Standard", level_expert: "For experts", length: "Length (% of the word range)", avoid: "What to avoid (one per line)", extra: "More rules for the AI",
    know: "What the AI may know", k_name: "First and last name", k_birth: "Birth dates and times", k_place: "Places (city, country)", k_gift: "Gift data (from, for, message)", k_house: "Knowledge of House of Venus", k_shop: "Shop and products",
    own: "Empty = like House of Venus", reset: "Defaults", chain: "Show the model order", free: "free", sub: "subscription", paid: "paid",
  },
  it: {
    how: "Come scegliere i modelli", mode_ladder: "Scaletta: in ordine, finché uno scrive", mode_single: "Un solo modello", mode_pick: "I primi N della lista", mode_random: "N in ordine casuale",
    n: "Quanti modelli (N)", models: "Modelli (in ordine; vuoto = i modelli del prodotto, poi la catena «write»)", exclude: "Non usare mai (un modello o un intero fornitore)", add: "Aggiungi", cost: "Costo",
    cost_any: "Tutti", cost_free: "Solo gratuiti", cost_freeFirst: "Prima i gratuiti", cost_paid: "Solo a pagamento", fallback: "Se falliscono tutti, prova la catena di House of Venus", priority: "Sempre prima i gratuiti, poi l’abbonamento, poi a consumo",
    quality: "Qualità del testo", langCheck: "Controlla la lingua (titoli e testo in una sola lingua; traduce o prova il modello dopo)", clean: "Pulisci il testo (niente #, **, emoji, frasi inutili, sezioni vuote)",
    style: "Stile", tone: "Tono", tone_house: "Come House of Venus (predefinito)", tone_warm: "Caldo", tone_elegant: "Elegante", tone_poetic: "Poetico", tone_plain: "Semplice", tone_direct: "Concreto", tone_playful: "Leggero",
    level: "Livello", level_simple: "Per principianti", level_standard: "Standard", level_expert: "Per esperti", length: "Lunghezza (% delle parole)", avoid: "Cosa evitare (uno per riga)", extra: "Regole in più per l'IA",
    know: "Cosa può sapere l'IA", k_name: "Nome e cognome", k_birth: "Date e ore di nascita", k_place: "Luoghi (città, paese)", k_gift: "Dati del regalo (da chi, per chi, messaggio)", k_house: "Conoscenza di House of Venus", k_shop: "Negozio e prodotti",
    own: "Vuoto = come House of Venus", reset: "Predefinito", chain: "Mostra l'ordine dei modelli", free: "gratis", sub: "abbonamento", paid: "a pagamento",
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
  it: { inList: "Modelli inseriti", noneIn: "Nessun modello inserito: vale la regola scritta sopra.", addT: "Aggiungi un modello:", bFree: "Gratis", bSub: "Abbonamento", bPaid: "A consumo (API)", infoM: "Scheda del modello", def: "Predefinito", opt: "Ottimizzato", defH: "Torna alle impostazioni iniziali", optH: "Sceglie i modelli con più successi negli ultimi 30 giorni", optNone: "Non ci sono ancora abbastanza dati sui modelli.", search: "Cerca", pick: "Scegli un modello", find: "Cerca il modello…", none: "Nessun modello trovato (serve la chiave del servizio).", loading: "Carico i modelli…", close: "Chiudi", house: "Come House of Venus", houseNow: "Adesso House of Venus usa", info: "Le regole di House of Venus", change: "Cambia le regole di House of Venus", useHere: "Usa quest'ordine solo per questo prodotto", empty: "vuoto", chainHint: "Poi puoi spostare (↑) o togliere (×) i modelli qui sopra in «Modelli».", tipsT: "Consigliati (ultimi 30 giorni)", tipsL: "Riusciti / provati, tempo medio, ultimo uso. Tocca per aggiungere.", recent: "Usati di recente", all: "Tutti i modelli del servizio", ok: "riusciti", slots: "{n} di {max}", full: "Hai già {max} modelli: togline uno o alza «Quanti modelli».", added: "aggiunto", set: "Impostazioni di questo modello", temp: "Temperatura", maxTok: "Token massimi", reason: "Ragionamento", rDef: "come il prodotto", tout: "Attesa max (s)", reset: "Togli le impostazioni", noData: "Ancora nessun dato: dopo i primi report qui vedrai quali modelli funzionano meglio." },
  en: { inList: "Models added", noneIn: "No model added: the rule above applies.", addT: "Add a model:", bFree: "Free", bSub: "Subscription", bPaid: "Pay per use (API)", infoM: "Model card", def: "Default", opt: "Optimized", defH: "Back to the first settings", optH: "Picks the models that succeeded most in the last 30 days", optNone: "Not enough data on the models yet.", search: "Search", pick: "Choose a model", find: "Search the model…", none: "No model found (the service needs its key).", loading: "Loading the models…", close: "Close", house: "Like House of Venus", houseNow: "House of Venus now uses", info: "The House of Venus rules", change: "Change the House of Venus rules", useHere: "Use this order for this product only", empty: "empty", chainHint: "Then move (↑) or remove (×) the models above in «Models».", tipsT: "Suggested (last 30 days)", tipsL: "Succeeded / tried, average time, last use. Tap to add.", recent: "Used recently", all: "All the models of the service", ok: "succeeded", slots: "{n} of {max}", full: "You already have {max} models: remove one or raise «How many models».", added: "added", set: "Settings of this model", temp: "Temperature", maxTok: "Max tokens", reason: "Thinking", rDef: "like the product", tout: "Max wait (s)", reset: "Remove the settings", noData: "No data yet: after the first reports you will see here which models work best." },
  pl: { inList: "Dodane modele", noneIn: "Brak dodanych modeli: obowiązuje zasada powyżej.", addT: "Dodaj model:", bFree: "Darmowy", bSub: "Abonament", bPaid: "Płatny za użycie (API)", infoM: "Karta modelu", def: "Domyślne", opt: "Optymalne", defH: "Powrót do ustawień początkowych", optH: "Wybiera modele z największą skutecznością w ostatnich 30 dniach", optNone: "Za mało danych o modelach.", search: "Szukaj", pick: "Wybierz model", find: "Szukaj modelu…", none: "Nie znaleziono modeli (usługa potrzebuje klucza).", loading: "Wczytuję modele…", close: "Zamknij", house: "Jak w House of Venus", houseNow: "House of Venus używa teraz", info: "Zasady House of Venus", change: "Zmień zasady House of Venus", useHere: "Użyj tej kolejności tylko dla tego produktu", empty: "puste", chainHint: "Potem przesuń (↑) lub usuń (×) modele powyżej w «Modele».", tipsT: "Polecane (ostatnie 30 dni)", tipsL: "Udane / próby, średni czas, ostatnie użycie. Dotknij, aby dodać.", recent: "Ostatnio używane", all: "Wszystkie modele usługi", ok: "udanych", slots: "{n} z {max}", full: "Masz już {max} modele: usuń jeden albo zwiększ «Ile modeli».", added: "dodany", set: "Ustawienia tego modelu", temp: "Temperatura", maxTok: "Maks. tokenów", reason: "Myślenie", rDef: "jak produkt", tout: "Maks. czekanie (s)", reset: "Usuń ustawienia", noData: "Brak danych: po pierwszych raportach zobaczysz tu, które modele działają najlepiej." },
} as const;
export type HXT = (typeof HX)[keyof typeof HX];
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

/** «provider:model» from what a catalogue gives (some services already put their name in front). */
const withProv = (prov: string, m: string) => fixModel(m.startsWith(`${prov}:`) ? m : m.includes(":") && AI_PROVIDERS.some((p) => m.startsWith(`${p.k}:`)) ? m : `${prov}:${m}`);

export type Stat = { m: string; n: number; ok: number; ms: number; last: string };
let statsCache: { at: number; list: Stat[] } | null = null;
/** How the text models went in the last 30 days (reports, deep readings, assistant): from `vision_calls`. */
export async function modelStats(): Promise<Stat[]> {
  if (statsCache && Date.now() - statsCache.at < 120_000) return statsCache.list;
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const { data } = await supabaseBrowser().from("vision_calls").select("model, ok, ms, at").or("kind.like.gen:%,kind.like.deep:%,kind.like.chat%,kind.like.assist%").gte("at", since).order("at", { ascending: false }).limit(3000);
  const by = new Map<string, Stat>();
  for (const r of (data ?? []) as { model: string; ok: boolean; ms: number | null; at: string }[]) {
    const m = fixModel(r.model || "");
    if (!m) continue;
    const x = by.get(m) ?? { m, n: 0, ok: 0, ms: 0, last: r.at };
    x.n++; if (r.ok) { x.ok++; x.ms += r.ms ?? 0; }
    by.set(m, x);
  }
  const list = [...by.values()].map((x) => ({ ...x, ms: x.ok ? Math.round(x.ms / x.ok) : 0 }));
  statsCache = { at: Date.now(), list };
  return list;
}
const pct = (s: Stat) => Math.round((s.ok / Math.max(1, s.n)) * 100);
/** The best text models lately: at least 2 tries and half of them succeeded, the most reliable and fastest first. */
export async function optimizedModels(n = 4): Promise<string[]> {
  const st = await modelStats().catch(() => [] as Stat[]);
  return st.filter((s) => s.n >= 2 && pct(s) >= 50).sort((a, b) => pct(b) - pct(a) || (a.ms || 9e9) - (b.ms || 9e9)).slice(0, n).map((s) => s.m);
}
/** «Default» and «Optimized» buttons, top right of a block. */
export function DefOpt({ x, onDef, onOpt }: { x: HXT; onDef: () => void; onOpt: () => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <span className="flex shrink-0 gap-1.5">
      <button type="button" title={x.defH} onClick={onDef} className="h-8 rounded-full border border-black/10 px-3 text-[11px] normal-case tracking-normal hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/5">{x.def}</button>
      <button type="button" title={x.optH} disabled={busy} onClick={async () => { setBusy(true); try { await onOpt(); } finally { setBusy(false); } }} className="h-8 rounded-full bg-[#B08D57] px-3 text-[11px] normal-case tracking-normal text-white hover:bg-[#8A6A33] disabled:opacity-50">{busy ? "…" : `✦ ${x.opt}`}</button>
    </span>
  );
}
function StatChip({ s, x }: { s: Stat; x: HXT }) {
  const p = pct(s);
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-[10px]">
      <span className={cn("rounded-full px-1.5 py-0.5 font-semibold", p >= 70 ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : p >= 35 ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-red-500/15 text-red-700 dark:text-red-300")}>{p}%</span>
      <span className="opacity-60">{s.ok}/{s.n} {x.ok}{s.ms ? ` · ${Math.round(s.ms / 1000)} s` : ""}</span>
    </span>
  );
}

type Bill3 = "free" | "sub" | "paid";
const billCache: Record<string, Bill3> = {};
/** How a model is paid: from the service's catalogue (exact, with the house subscriptions) or guessed from the service. */
function BillPill({ m, b, x }: { m: string; b?: Bill3 | null; x: HXT }) {
  const ctx = useBill();
  const g = modelBill(m, {}, ctx);
  const v: Bill3 = b ?? billCache[m] ?? (g === "free" || g === "trial" ? "free" : g === "sub" ? "sub" : "paid");
  const txt = v === "free" ? x.bFree : v === "sub" ? x.bSub : x.bPaid;
  return <span title={txt} className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap", v === "free" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : v === "sub" ? "bg-violet-500/15 text-violet-700 dark:text-violet-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-200")}>{txt}{!b && !billCache[m] && g === "subpaid" ? "?" : ""}</span>;
}
function InfoBtn({ m, x, className }: { m: string; x: HXT; className?: string }) {
  return <button type="button" aria-label={x.infoM} title={x.infoM} onClick={(e) => { e.stopPropagation(); openModelCard(m); }} className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded border border-black/10 text-[13px] font-semibold text-[#8A6A33] hover:border-[#B08D57] dark:border-white/10 dark:text-[#e6c98c]", className)}>i</button>;
}

/**
 * Pop-up to choose a model: on top the suggested ones (how they went lately: % succeeded, average time) and the
 * recently used, below every model of the chosen service. With `left` > 1 it stays open to add more (1 of 3, 2 of 3…).
 */
export function ModelPicker({ prov0, onPick, onClose, x, chosen = [], left, max }: { prov0: string; onPick: (m: string) => void; onClose: () => void; x: HXT; chosen?: string[]; left?: number; max?: number }) {
  const [prov, setProv] = useState(prov0);
  const [opts, setOpts] = useState<string[] | null>(null);
  const [q, setQ] = useState("");
  const [stats, setStats] = useState<Stat[] | null>(null);
  const [tips, setTips] = useState(true);
  const [have, setHave] = useState<string[]>(chosen);
  const [room, setRoom] = useState(left ?? 1);
  const [bills, setBills] = useState<Record<string, Bill3>>({});
  const load = async (pv: string) => {
    setOpts(null);
    const r = await aiModels(pv);
    const b: Record<string, Bill3> = {};
    for (const i of ("info" in r ? r.info : undefined) ?? []) if (i.billing) { b[fixModel(i.id)] = i.billing; billCache[fixModel(i.id)] = i.billing; }
    setBills((o) => ({ ...o, ...b }));
    setOpts(r.ok ? (r.models ?? []) : []);
  };
  useEffect(() => { void load(prov0); void modelStats().then(setStats).catch(() => setStats([])); }, [prov0]);
  const pick = (m: string) => {
    if (have.includes(m)) return;
    onPick(m);
    setHave((h) => [...h, m]);
    const r = room - 1;
    setRoom(r);
    if (r <= 0) onClose();
  };
  const ql = q.toLowerCase();
  const list = (opts ?? []).map((m) => withProv(prov, m)).filter((m) => m.toLowerCase().includes(ql)).slice(0, 300);
  const st = new Map((stats ?? []).map((s) => [s.m, s]));
  const best = (stats ?? []).filter((s) => s.n >= 2 && (!ql || s.m.toLowerCase().includes(ql))).sort((a, b) => pct(b) - pct(a) || b.n - a.n).slice(0, 8);
  const recent = (stats ?? []).filter((s) => !ql || s.m.toLowerCase().includes(ql)).sort((a, b) => b.last.localeCompare(a.last)).slice(0, 6);
  const row = (m: string, s?: Stat) => (
    <li key={m} className={cn("flex items-center gap-1.5 rounded-lg border pr-1.5", have.includes(m) ? "border-[#B08D57]/60 bg-[#B08D57]/10" : "border-black/10 hover:border-[#B08D57] dark:border-white/10")}>
      <button type="button" disabled={have.includes(m)} className="min-w-0 flex-1 py-2.5 pl-3 text-left" onClick={() => pick(m)}>
        <span className="block truncate font-mono text-xs">{have.includes(m) ? "✓ " : ""}{m}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          <BillPill m={m} b={bills[m]} x={x} />
          {s ? <StatChip s={s} x={x} /> : null}
        </span>
      </button>
      <InfoBtn m={m} x={x} />
    </li>
  );
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-2xl dark:bg-[#17151A]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">{x.pick}{max ? <span className="ml-2 rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[11px] text-[#8A6A33] dark:text-[#e6c98c]">{fill(x.slots, { n: have.length, max })}</span> : null}</p>
          <button type="button" className="h-9 rounded-full border border-black/10 px-3 text-xs dark:border-white/15" onClick={onClose}>{x.close}</button>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-[150px_1fr]">
          <select className={inputClass} value={prov} onChange={(e) => { setProv(e.target.value); void load(e.target.value); }}>{AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}</select>
          <input autoFocus className={inputClass} placeholder={x.find} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="mt-3 min-h-0 flex-1 space-y-4 overflow-y-auto">
          <section className="rounded-xl border border-[#B08D57]/30 bg-[#B08D57]/[0.05] p-2.5">
            <button type="button" onClick={() => setTips(!tips)} className="flex w-full items-center justify-between text-left text-[11px] font-semibold tracking-[0.12em] text-[#8A6A33] uppercase dark:text-[#e6c98c]">{x.tipsT}<span aria-hidden>{tips ? "−" : "+"}</span></button>
            {tips && (
              <>
                <p className="mt-1 text-[11px] text-black/55 dark:text-white/55">{x.tipsL}</p>
                {stats === null && <p className="py-3 text-center text-xs opacity-60">{x.loading}</p>}
                {stats && !stats.length && <p className="py-3 text-xs opacity-60">{x.noData}</p>}
                {best.length > 0 && <ul className="mt-2 space-y-1">{best.map((s) => row(s.m, s))}</ul>}
                {recent.length > 0 && (
                  <>
                    <p className="mt-3 text-[10px] tracking-[0.14em] text-black/50 uppercase dark:text-white/50">{x.recent}</p>
                    <ul className="mt-1 space-y-1">{recent.map((s) => row(s.m, s))}</ul>
                  </>
                )}
              </>
            )}
          </section>
          <section>
            <p className="mb-1 text-[10px] tracking-[0.14em] text-black/50 uppercase dark:text-white/50">{x.all}</p>
            <ul className="space-y-1">
              {opts === null && <li className="py-6 text-center text-xs opacity-60">{x.loading}</li>}
              {opts !== null && !list.length && <li className="py-6 text-center text-xs opacity-60">{x.none}</li>}
              {list.map((m) => row(m, st.get(m)))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/** The settings of one model inside a policy (temperature, max tokens, thinking, wait). Empty = like the product. */
function ModelOptsBox({ v, set, x }: { v: ModelOpts; set: (v: ModelOpts | null) => void; x: HXT }) {
  const n = (k: "temperature" | "maxTokens" | "timeout", raw: string) => { const o = { ...v }; if (raw === "") delete o[k]; else o[k] = Number(raw); set(Object.keys(o).length ? o : null); };
  return (
    <div className="mt-1 mb-2 ml-7 grid gap-2 rounded-lg border border-black/10 p-3 sm:grid-cols-4 dark:border-white/10">
      <p className="text-[11px] font-semibold sm:col-span-4">{x.set}</p>
      <label className="block"><span className={labelClass}>{x.temp}</span><NumInput type="number" step={0.05} min={0} max={2} className={inputClass} placeholder="0.75" value={v.temperature ?? ""} onChange={(e) => n("temperature", e.target.value)} /></label>
      <label className="block"><span className={labelClass}>{x.maxTok}</span><NumInput type="number" step={500} min={200} max={32000} className={inputClass} placeholder="auto" value={v.maxTokens ?? ""} onChange={(e) => n("maxTokens", e.target.value)} /></label>
      <label className="block"><span className={labelClass}>{x.reason}</span>
        <select className={inputClass} value={v.reasoning ?? ""} onChange={(e) => { const o = { ...v }; if (!e.target.value) delete o.reasoning; else o.reasoning = e.target.value as ModelOpts["reasoning"]; set(Object.keys(o).length ? o : null); }}>
          <option value="">{x.rDef}</option><option value="low">low</option><option value="medium">medium</option><option value="high">high</option>
        </select>
      </label>
      <label className="block"><span className={labelClass}>{x.tout}</span><NumInput type="number" min={10} max={150} className={inputClass} placeholder="150" value={v.timeout ?? ""} onChange={(e) => n("timeout", e.target.value)} /></label>
      <button type="button" className={cn(btnGhost, "sm:col-span-4 sm:justify-self-start")} onClick={() => set(null)}>{x.reset}</button>
    </div>
  );
}

export function ModelList({ label, list, set, t, x, max, opts, setOpts, ping, actions }: { label: string; list: string[]; set: (v: string[]) => void; t: { add: string }; x: HXT; max?: number; opts?: Record<string, ModelOpts>; setOpts?: (v: Record<string, ModelOpts>) => void; ping?: string; actions?: React.ReactNode }) {
  const [prov, setProv] = useState<string>(AI_PROVIDERS[0]?.k ?? "nano");
  const [pick, setPick] = useState(false);
  const [cat, setCat] = useState<string[]>([]);
  const [v, setV] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [stats, setStats] = useState<Stat[]>([]);
  const [pg, setPg] = useState<Record<string, string>>({});
  useEffect(() => { void modelStats().then(setStats).catch(() => {}); }, []);
  const st = new Map(stats.map((s) => [s.m, s]));
  const id = `gp-${label.length}-${list.length}`;
  const left = max ? Math.max(0, max - list.length) : 99;
  const add = (raw: string) => { const r = raw.trim(); if (!r || !left) return; const m = AI_PROVIDERS.some((p) => p.k === r) ? r : withProv(r.includes(":") ? r.slice(0, r.indexOf(":")) : prov, r); if (!list.includes(m)) set([...list, m]); setV(""); };
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
        <span className={cn(labelClass, "mb-0")}>{label}{max ? <span className={cn("ml-2 rounded-full px-2 py-0.5 text-[10px] normal-case tracking-normal", left ? "bg-[#B08D57]/15 text-[#8A6A33] dark:text-[#e6c98c]" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300")}>{fill(x.slots, { n: list.length, max })}</span> : null}</span>
        {actions}
      </div>
      <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
        <div className="p-3">
          <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-black/50 uppercase dark:text-white/50">{x.inList} · {list.length}</p>
          {!list.length && <p className="text-xs text-black/50 dark:text-white/50">{x.noneIn}</p>}
          <ol className="space-y-2">
            {list.map((m, i) => (
              <li key={m + i} className={cn("rounded-lg border p-2", max && i >= max ? "border-red-400/50 opacity-60" : "border-black/10 bg-black/[0.015] dark:border-white/10 dark:bg-white/[0.03]")}>
                <div className="flex items-start gap-2">
                  <span className="mt-1.5 w-5 shrink-0 text-right font-mono text-[11px] text-black/50 dark:text-white/50">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <code className="block font-mono text-xs break-all">{m}</code>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <BillPill m={m} x={x} />
                      {st.get(m) && <StatChip s={st.get(m)!} x={x} />}
                      {opts?.[m] && <span className="rounded-full bg-[#B08D57]/15 px-1.5 py-0.5 text-[9.5px] text-[#8A6A33] dark:text-[#e6c98c]">⚙ {Object.entries(opts[m]!).map(([k, v]) => `${k} ${v}`).join(" · ")}</span>}
                      {pg[m] && <span className="max-w-[12rem] truncate text-[10px] text-black/55 dark:text-white/55">{pg[m]}</span>}
                    </span>
                  </div>
                  <span className="flex shrink-0 flex-wrap justify-end gap-1">
                    {ping && <button type="button" className="h-8 rounded border border-black/10 px-2 text-[11px] dark:border-white/10" onClick={async () => { setPg((o) => ({ ...o, [m]: "…" })); const r = await aiPing(m); setPg((o) => ({ ...o, [m]: r.ok ? `✓ ${r.ms} ms` : `✗ ${r.error ?? ""}`.slice(0, 40) })); }}>{ping}</button>}
                    <InfoBtn m={m} x={x} />
                    {setOpts && <button type="button" aria-label={x.set} title={x.set} className={cn("h-8 w-8 rounded border text-sm", opts?.[m] ? "border-[#B08D57] text-[#B08D57]" : "border-black/10 dark:border-white/10")} onClick={() => setOpen(open === m ? null : m)}>⚙</button>}
                    <button type="button" aria-label="up" disabled={!i} className="h-8 w-8 rounded border border-black/10 disabled:opacity-30 dark:border-white/10" onClick={() => { const a2 = [...list]; [a2[i - 1], a2[i]] = [a2[i]!, a2[i - 1]!]; set(a2); }}>↑</button>
                    <button type="button" aria-label="remove" className="h-8 w-8 rounded border border-black/10 text-red-600 dark:border-white/10" onClick={() => set(list.filter((_, j) => j !== i))}>×</button>
                  </span>
                </div>
                {setOpts && open === m && <ModelOptsBox v={opts?.[m] ?? {}} x={x} set={(o) => { const n = { ...(opts ?? {}) }; if (o) n[m] = o; else delete n[m]; setOpts(n); }} />}
              </li>
            ))}
          </ol>
        </div>
        <div className="border-t border-black/10 bg-black/[0.02] p-3 dark:border-white/10 dark:bg-white/[0.02]">
          <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-black/50 uppercase dark:text-white/50">{x.addT}</p>
      {pick && <ModelPicker prov0={prov} x={x} chosen={list} left={left} max={max} onClose={() => setPick(false)} onPick={(m) => set([...list.filter((y) => y !== m), m].slice(0, max ?? 30))} />}
      {max && !left ? <p className="text-[11px] text-black/55 dark:text-white/55">{fill(x.full, { max })}</p> : (
        <div className="grid gap-2 sm:grid-cols-[150px_1fr_auto_auto]">
          <select className={inputClass} value={prov} onChange={async (e) => { setProv(e.target.value); setCat([]); const r = await aiModels(e.target.value); setCat(r.ok ? (r.models ?? []) : []); }}>
            {AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}
          </select>
          <input className={inputClass} list={id} placeholder="provider:model / provider" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(v); } }} onFocus={async () => { if (!cat.length) { const r = await aiModels(prov); setCat(r.ok ? (r.models ?? []) : []); } }} />
          <button type="button" className={btnGhost} disabled={!v.trim()} onClick={() => add(v)}>+ {t.add}</button>
          <button type="button" className={btnGhost} onClick={() => setPick(true)}>⌕ {x.search}</button>
          <datalist id={id}>{cat.slice(0, 400).map((m) => <option key={m} value={withProv(prov, m)} />)}</datalist>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}

export function GenPolicyEditor({ value, set, own = false, onChain, house, onHouse, initial, copySlot }: { /** Under each model list: «Copy to every other report / Copy to…» (product rules only). */ copySlot?: (field: "models" | "exclude") => React.ReactNode; value: Partial<GenPolicy>; set: (v: Partial<GenPolicy>) => void; own?: boolean; onChain?: () => Promise<{ m: string; billing: string }[] | null>; house?: Partial<GenPolicy>; onHouse?: () => void; /** The first settings of this product (gen-defaults.json): «Default» goes back to them. */ initial?: Partial<GenPolicy> }) {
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[11px] tracking-[0.2em] text-[#B08D57] uppercase">{t.how}</h3>
          <DefOpt x={x} onDef={() => set(own ? { ...(initial ?? {}) } : { ...GEN_POLICY_DEFAULT })} onOpt={async () => { const ms = await optimizedModels(4); if (!ms.length) { alert(x.optNone); return; } put(own ? { mode: "ladder", models: ms, fallback: true } : { mode: "ladder", models: ms, fallback: true, cost: "any" }); }} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {sel("mode", MODES, t.how)}
          <label className="block"><span className={labelClass}>{t.n}</span><NumInput type="number" min={1} max={10} className={inputClass} value={get("n")} onChange={(e) => put({ n: Number(e.target.value) })} /></label>
          {sel("cost", COSTS, t.cost)}
        </div>
        <ModelList label={t.models} list={value.models ?? []} set={(models) => put({ models })} t={t} x={x} max={(value.mode ?? (own ? hv("mode") : d.mode)) === "single" ? 1 : ["pick", "random"].includes(String(value.mode ?? (own ? hv("mode") : d.mode))) ? get("n") : undefined} opts={value.opts ?? {}} setOpts={(opts) => put({ opts })} />
        {copySlot?.("models")}
        <ModelList label={t.exclude} list={value.exclude ?? []} set={(exclude) => put({ exclude })} t={t} x={x} />
        {copySlot?.("exclude")}
        <Sw on={get("fallback")} set={(fallback) => put({ fallback })} label={t.fallback} />
        <Sw on={get("priority") !== false} set={(priority) => put({ priority })} label={t.priority} />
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
