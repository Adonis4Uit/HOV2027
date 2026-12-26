"use client";
/**
 * Admin › AI › Deep readings (owner's request, 25/12/2026: «the same thing as the reports»), also in the «AI» tab of the three doors of
 * Admin › Astro, Num, Matrix & Tarot (there only the readings of that subject). Tabs: every reading with its terminal, tokens, what was
 * sent and answered, automatic mark · the models in order, for all and for each reading · the prompts · a test without points · numbers ·
 * limits and diary. Saved in site_settings `ai_deep` (lib/ai-prompts.ts); written by the edge function `hov-deep`.
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LongText } from "@/components/deep/Levels";
import { Link } from "@/i18n/navigation";
import { DEEP_ASK, DEEP_COUTURE, DEEP_DEFAULT, DEEP_KINDS, DEEP_SYSTEM, DEEP_TALK, type DeepKind, type DeepKindCfg, type DeepSettings } from "@/lib/ai-prompts";
import { cn } from "@/lib/cn";
import { deepChain, deepClear, deepShow, deepTest, type DeepTest } from "@/lib/deep-client";
import { reportQuality } from "@/lib/report-quality";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { NumInput } from "@/components/ui/NumInput";
import { DefOpt, HX, ModelList, optimizedModels } from "./GenPolicyEditor";
import { ExamplesTab, TrialTab, type Draft } from "./DeepTrial";
import { DetailedInfo, Terminal, TX, type Ev } from "./GenProblems";
import { QualityMark } from "./GenQuality";
import { PROMPT_LANG, PromptBox } from "./PromptBox";
import { TokenFlow } from "./TokenFlow";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
type Tab = "runs" | "models" | "prompts" | "trial" | "examples" | "test" | "stats" | "rules";
const w = (pl: string, en: string, it: string) => ({ pl, en, it });
const KIND: Record<DeepKind, Record<L, string>> = {
  tarot: w("Tarot: pogłębiony", "Tarot: deep", "Tarocchi: approfondita"), tarotplus: w("Tarot: jeszcze głębszy", "Tarot: even deeper", "Tarocchi: ancora più profonda"),
  number: w("Numerologia: pogłębiona", "Numerology: deep", "Numerologia: approfondita"), numberplus: w("Numerologia: jeszcze głębsza", "Numerology: even deeper", "Numerologia: ancora più profonda"),
  matrix: w("Matryca: pogłębiona", "Matrix: deep", "Matrice: approfondita"), matrixplus: w("Matryca: jeszcze głębsza", "Matrix: even deeper", "Matrice: ancora più profonda"),
  compat: w("Zgodność dwóch osób", "Compatibility of two people", "Affinità di due persone"), solar: w("Rok słoneczny", "Solar return", "Rivoluzione solare"), scan: w("Skan kolorów i stylu", "Colour and style scan", "Scanner di colori e stile"),
  talk: w("Rozmowa z kartami i liczbami", "Talk with cards and numbers", "Parla con carte e numeri"),
};
const T = {
  tabs: { runs: w("Odczyty i terminal", "Readings and terminal", "Letture e terminale"), models: w("Modele", "Models", "Modelli"), prompts: w("Prompty", "Prompts", "Prompt"), trial: w("Dwie wersje", "Two versions", "Due versioni"), examples: w("Dobre przykłady", "Good examples", "Esempi buoni"), test: w("Test", "Test", "Prova"), stats: w("Liczby", "Numbers", "Numeri"), rules: w("Limity i dziennik", "Limits and diary", "Limiti e registro") } as Record<Tab, Record<L, string>>,
  lead: w("Odczyty pisane na życzenie: pogłębiony, jeszcze głębszy i rozmowa. Ceny są w HOV APP › Dostęp.", "The readings written on request: deep, even deeper and the talk. Prices are in HOV APP › Access.", "Le letture scritte su richiesta: approfondita, ancora più profonda e «parla con le carte». I prezzi sono in HOV APP › Accessi."), prices: w("Ceny i dostęp", "Prices and access", "Prezzi e accessi"),
  save: w("Zapisz", "Save", "Salva"), saved: w("Zapisano", "Saved", "Salvato"), unsaved: w("Masz niezapisane zmiany.", "You have changes to save.", "Hai modifiche da salvare."),
  none: w("Nie ma jeszcze żadnego odczytu. Zrób próbę w «Test»: nie kosztuje punktów i pojawi się tutaj.", "No readings yet. Try one in «Test»: it takes no points and will show here.", "Ancora nessuna lettura. Fanne una in «Prova»: non toglie punti e compare qui."), logOff: w("Dziennik jest wyłączony: widać tylko błędy. Włączysz go w «Limity i dziennik».", "The diary is off: only errors are kept. Switch it on in «Limits and diary».", "Il registro è spento: si vedono solo gli errori. Si accende in «Limiti e registro»."),
  st: { run: w("pisze…", "writing…", "sta scrivendo…"), ok: w("gotowy", "ready", "pronta"), bad: w("nieudany", "failed", "non riuscita"), stop: w("przerwany", "stopped", "interrotta") },
  testTag: w("próba", "test", "prova"), couture: w("Couture", "Couture", "Couture"), client: w("Klientka", "Client", "Cliente"), text: w("Tekst odczytu", "The reading", "Testo della lettura"), quality: w("Ocena automatyczna", "Automatic mark", "Voto automatico"), weak: w("Najsłabsze punkty", "Weakest points", "Punti più deboli"),
  q: { length: w("długość", "length", "lunghezza"), language: w("język", "language", "lingua"), titles: w("tytuły", "titles", "titoli"), ending: w("zakończenie", "ending", "finale"), repeats: w("powtórzenia", "repetitions", "ripetizioni"), personal: w("osobisty ton", "personal tone", "quanto è personale"), clean: w("czystość tekstu", "clean text", "pulizia del testo") } as Record<string, Record<L, string>>,
  keepEx: w("Zachowaj jako przykład", "Keep as an example", "Tieni come esempio"), verB: w("Wersja B (zakładka «Dwie wersje»)", "Version B (tab «Two versions»)", "Versione B (scheda «Due versioni»)"),
  words: w("słów", "words", "parole"), more: w("Pokaż więcej", "Show more", "Mostra altre"), every: w("Wszystkie odczyty", "All the readings", "Tutte le letture"), all: w("Wszystkie", "All", "Tutte"), bad: w("Z problemami", "With problems", "Con problemi"), tests: w("Próby", "Tests", "Prove"),
  allModels: w("Modele wszystkich odczytów, w kolejności", "Models of all the readings, in order", "Modelli di tutte le letture, in ordine"),
  allModelsH: w("Pisze pierwszy; jeśli nie odpowie, drugi, potem trzeci. Pusto = kolejność House of Venus (Raporty › Zasady AI). Po Twoich modelach próbują te domowe, chyba że zapas jest tam wyłączony.", "The first one writes; if it does not answer the second does, then the third. Empty = the House of Venus order (Reports › AI rules). After yours the House of Venus models are tried, unless the reserve is off there.", "Scrive il primo; se non risponde tocca al secondo, poi al terzo. Vuoto = ordine di House of Venus (Report › Regole IA). Dopo i tuoi provano quelli di House of Venus, a meno che lì la riserva sia spenta."),
  ownModels: w("Tylko dla tego odczytu", "Only for this reading", "Solo per questa lettura"), ownH: w("Pusto = modele wszystkich odczytów.", "Empty = the models of all the readings.", "Vuoto = i modelli di tutte le letture."), chain: w("Pokaż, kto napisze", "Show who will write", "Mostra chi scriverà"),
  pLead: w("To jest dokładnie to, co wysyłamy. Na końcu dochodzą: wiedza House of Venus (AI › Przełączniki) i zasady stylu (Raporty › Zasady AI). Całość zobaczysz w «Test».", "This is exactly what is sent. At the end the House of Venus knowledge (AI › Switches) and the writing rules (Reports › AI rules) are added. See the whole in «Test».", "È esattamente quello che inviamo. In fondo si aggiungono le conoscenze di House of Venus (IA › Interruttori) e le regole di scrittura (Report › Regole IA). Il testo completo lo vedi in «Prova»."),
  pWho: w("Kim jest autor («jesteś astrologiem…»)", "Who writes («you are the astrologer…»)", "Chi scrive («sei l'astrologo…»)"), pAsk: w("Prośba z danymi", "The request with the data", "La richiesta con i dati"), pCout: w("Dodatek Couture (tylko styl i ubrania)", "The Couture addition (only style and clothes)", "Aggiunta Couture (solo stile e abiti)"), pTalk: w("Kto odpowiada w rozmowie", "Who answers in the talk", "Chi risponde quando si parla con le carte"),
  pKind: w("Każdy odczyt", "Each reading", "Ogni lettura"), pBrief: w("O czym ma pisać", "What to write about", "Di che cosa deve scrivere"), on: w("Włączony", "On", "Accesa"), wordsN: w("Słów od–do", "Words from–to", "Parole da–a"), sects: w("Rozdziałów od–do", "Chapters from–to", "Capitoli da–a"), temp: w("Swoboda (0–1,5)", "Freedom (0–1.5)", "Libertà (0–1,5)"), tok: w("Maks. tokenów", "Max tokens", "Token massimi"), minC: w("Najmniej znaków", "Fewest characters", "Caratteri minimi"),
  b: { language: w("język klientki", "the client's language", "lingua del cliente"), sections: w("ile rozdziałów", "how many chapters", "quanti capitoli"), words: w("ile słów", "how many words", "quante parole"), brief: w("o czym", "what about", "di che cosa"), couture: w("dodatek Couture", "the Couture addition", "aggiunta Couture"), subject: w("temat lub pytanie", "subject or question", "tema o domanda"), member: w("imię i znaki klientki", "the client's name and signs", "nome e segni del cliente"), data: w("karty lub liczby", "cards or numbers", "carte o numeri"), about: w("karty, matryca albo liczby", "cards, Matrix or numbers", "carte, matrice o numeri"), styled: w("jeśli Couture", "when Couture", "se è Couture") },
  tLead: w("Pisze jak dla klientki, z ustawieniami, które widzisz teraz (także niezapisanymi). Nie zabiera punktów i nic nie trafia na niczyje konto.", "Writes as for a client, with the settings you see now (also the ones not saved). Takes no points and nothing goes to anyone's account.", "Scrive come per un cliente, con le impostazioni che vedi adesso (anche non salvate). Non toglie punti e non finisce nel conto di nessuno."),
  tKind: w("Odczyt", "Reading", "Lettura"), tLang: w("Język", "Language", "Lingua"), tModel: w("Tylko ten model (puste = kolejność)", "Only this model (empty = the order)", "Solo questo modello (vuoto = l'ordine)"), tData: w("Dane, które widzi model", "The data the model sees", "I dati che vede il modello"), tQ: w("Pytanie", "Question", "Domanda"), show: w("Pokaż, co wysyłamy", "Show what is sent", "Mostra che cosa inviamo"), run: w("Napisz odczyt", "Write the reading", "Scrivi la lettura"), busy: w("Pisze… (do 2 minut)", "Writing… (up to 2 minutes)", "Sta scrivendo… (fino a 2 minuti)"), badJson: w("Dane nie są poprawnym JSON.", "The data are not valid JSON.", "I dati non sono un JSON valido."), diary: w("Otwórz terminal tej próby", "Open the terminal of this test", "Apri il terminale di questa prova"),
  s30: w("Ostatnie 30 dni", "Last 30 days", "Ultimi 30 giorni"), sN: w("Odczytów", "Readings", "Letture"), sOk: w("Udanych wywołań", "Calls that worked", "Chiamate riuscite"), sMs: w("Średni czas", "Average time", "Tempo medio"), sTok: w("Tokenów na odczyt", "Tokens per reading", "Token per lettura"), sCost: w("Koszt", "Cost", "Costo"), sEst: w("gdyby były płatne", "if they were paid", "se fossero a pagamento"), byKind: w("Według odczytu", "By reading", "Per lettura"), byModel: w("Według modelu", "By model", "Per modello"), nothing: w("Brak danych z ostatnich 30 dni.", "Nothing in the last 30 days.", "Niente negli ultimi 30 giorni."),
  log: w("Zapisuj pełny dziennik", "Keep the full diary", "Tieni il registro completo"), logH: w("Prompt, odpowiedź, tokeny i czas każdego odczytu. Wyłączony: zostają tylko błędy i liczby.", "Prompt, answer, tokens and time of every reading. Off: only errors and numbers are kept.", "Prompt, risposta, token e tempo di ogni lettura. Spento: restano solo errori e numeri."), privacy: w("Dziennik zawiera imiona, daty urodzenia i pytania klientek, a widzi go cały zespół. Przed otwarciem sklepu wyłącz go albo skróć do kilku dni.", "The diary holds names, birth dates and questions of clients, and the whole team can see it. Before the shop opens switch it off or keep it a few days.", "Il registro contiene nomi, date di nascita e domande dei clienti, e lo vede tutto lo staff. Prima dell'apertura spegnilo o tienilo solo pochi giorni."),
  keep: w("Ile dni przechowywać", "Days to keep it", "Per quanti giorni"), perDay: w("Odczytów dziennie na osobę", "Readings a day per person", "Letture al giorno a persona"), talkDay: w("Pytań dziennie na osobę", "Questions a day per person", "Domande al giorno a persona"), clear: w("Wyczyść dziennik", "Empty the diary", "Svuota il registro"), sure: w("Usunąć wszystkie zapisy dziennika? Odczyty klientek zostają na ich kontach.", "Delete every line of the diary? The clients' readings stay in their accounts.", "Cancellare tutte le righe del registro? Le letture dei clienti restano nei loro account."), cleared: w("Dziennik wyczyszczony", "Diary emptied", "Registro svuotato"),
} as const;

type Row = { id: number; at: string; job: string; level: string; step: string; model: string | null; ms: number | null; msg: string | null; run: string | null; usr: string | null; test: string | null; lang: string | null; subject: string | null; style: string | null; cost: string | null; tin: string | null; tout: string | null };
type Run = { run: string; at: string; kind: DeepKind; st: "run" | "ok" | "bad" | "stop"; usr: string | null; test: boolean; lang: string; subject: string; style: boolean; model: string; ms: number; cost: number | null; tin: number; tout: number; fails: number };
const SEL = "id, at, job, level, step, model, ms, msg, run:detail->>run, usr:detail->>user, test:detail->>test, lang:detail->>lang, subject:detail->>subject, style:detail->>style, cost:detail->>cost, tin:detail->>tokensIn, tout:detail->>tokensOut";
function group(rows: Row[]): Run[] {
  const m = new Map<string, Run>();
  for (const r of [...rows].sort((a, b) => a.id - b.id)) {
    if (!r.run) continue;
    const x = m.get(r.run) ?? { run: r.run, at: r.at, kind: r.job.slice(5) as DeepKind, st: "run", usr: r.usr, test: r.test === "true", lang: "", subject: "", style: false, model: "", ms: 0, cost: null, tin: 0, tout: 0, fails: 0 };
    if (r.step === "chain") { x.lang = r.lang ?? ""; x.subject = r.subject ?? ""; x.style = r.style === "true"; }
    if (r.step === "failed") { x.fails++; x.ms += r.ms ?? 0; x.model = r.model ?? x.model; }
    if (r.step === "written") { x.st = "ok"; x.model = r.model ?? ""; x.ms += r.ms ?? 0; x.cost = r.cost ? Number(r.cost) : null; x.tin = Number(r.tin) || 0; x.tout = Number(r.tout) || 0; }
    if (r.step === "gave-up") x.st = "bad";
    m.set(r.run, x);
  }
  // With no end after three minutes the server stopped it.
  return [...m.values()].map((x) => (x.st === "run" && Date.now() - Date.parse(x.at) > 180_000 ? { ...x, st: "stop" as const } : x)).sort((a, b) => b.at.localeCompare(a.at));
}
const SAMPLE: Partial<Record<DeepKind, unknown>> = {
  tarot: { question: "What should I pay attention to in the coming weeks?", spread: "Past, present, future", cards: [{ position: "Past", card: "The Hermit", upright: true }, { position: "Present", card: "Queen of Cups", upright: true }, { position: "Future", card: "The Star", upright: false }], sky: { sun: "scorpio", moon: "taurus", venus: "libra" } },
  number: { numbers: { "Life path": "7 The Seeker", Expression: "3 The Artist", "Soul urge": "6 The Heart", Birthday: "16", "Personal year": "1" }, facts: ["Missing numbers: 2, 8", "Repeated number: 1 (three times)"] },
  matrix: { numbers: { "Day (left)": "16 The Tower", "Month (top)": "7 The Chariot", "Year (right)": "21 The World", "Karmic tail": "9 The Hermit", Centre: "17 The Star" }, facts: ["Love line: 6, 17, 11", "Money line: 5, 8, 13"] },
  compat: { a: { name: "Anna", sun: "leo", venus: "virgo", mars: "aries", moon: "pisces" }, b: { name: "Marco", sun: "aquarius", venus: "pisces", mars: "gemini", moon: "cancer" }, scores: { attraction: 78, talk: 64, values: 71 } },
  solar: { year: "2027", sun: "scorpio in the 4th house", ascendant: "cancer", moon: "gemini in the 11th house", venus: "libra in the 3rd house", jupiter: "leo in the 1st house" },
  scan: { season: "Soft autumn", palette: ["terracotta", "olive", "camel"], contrast: "medium", body: "soft lines", venus: "taurus" },
};
const sample = (k: DeepKind) => SAMPLE[k] ?? SAMPLE[k.replace("plus", "") as DeepKind] ?? SAMPLE.tarot;

export function DeepManager({ initial, scope }: { initial: DeepSettings; /** Only these readings (the three doors). */ scope?: readonly DeepKind[] }) {
  const lc = useLocale(), l = (["pl", "en", "it"].includes(lc) ? lc : "en") as L, toast = useToast(), kinds = useMemo(() => DEEP_KINDS.filter((k) => !scope || scope.includes(k)), [scope]);
  const [tab, setTab] = useState<Tab>("runs"), [s, setS] = useState(initial), [kept, setKept] = useState(initial), [focus, setFocus] = useState<string | null>(null), [draft, setDraft] = useState<Draft | null>(null), [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(s) !== JSON.stringify(kept);
  const save = async (next = s) => { setBusy(true); const r = await setSetting("ai_deep", next); setBusy(false); if (r.ok) { setS(next); setKept(next); } toast(r.ok ? T.saved[l] : r.error, r.ok ? "ok" : "error"); };
  const kind = (k: DeepKind, p: Partial<DeepKindCfg>) => setS((o) => ({ ...o, kinds: { ...o.kinds, [k]: { ...o.kinds[k], ...p } } }));
  const example = (d: Draft) => { setDraft(d); setTab("examples"); };
  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/75 dark:text-white/75">{T.lead[l]} <Link href="/admin/hovapp?tab=access" className="whitespace-nowrap text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]">{T.prices[l]}</Link></p>
      <div role="tablist" className="flex flex-wrap gap-2">{(Object.keys(T.tabs) as Tab[]).map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 rounded-full border px-4 text-[15px]", tab === k ? "border-[#B08D57] bg-[#B08D57]/15 font-medium" : "border-black/10 dark:border-white/15")}>{T.tabs[k][l]}</button>)}</div>
      {tab === "runs" && <Runs l={l} s={s} kinds={kinds} focus={focus} logOn={kept.log} onExample={example} />}
      {tab === "models" && <Models l={l} s={s} setS={setS} kinds={kinds} kind={kind} />}
      {tab === "prompts" && <Prompts l={l} s={s} setS={setS} kinds={kinds} kind={kind} />}
      {tab === "trial" && <TrialTab l={l} s={s} setS={setS} kinds={kinds} names={KIND} />}
      {tab === "examples" && <ExamplesTab l={l} s={s} setS={setS} kinds={kinds} names={KIND} draft={draft} onDraft={setDraft} />}
      {tab === "test" && <Try l={l} s={s} kinds={kinds} onExample={example} onOpen={(r) => { setFocus(r); setTab("runs"); }} />}
      {tab === "stats" && <Stats l={l} kinds={kinds} />}
      {tab === "rules" && (
        <Card>
          <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={s.log} onChange={(e) => setS({ ...s, log: e.target.checked })} className="mt-1 h-5 w-5 accent-[#B08D57]" /><span><span className="block text-[15px] font-medium">{T.log[l]}</span><span className="mt-0.5 block text-sm leading-relaxed text-black/65 dark:text-white/65">{T.logH[l]}</span></span></label>
          <p className="mt-4 max-w-3xl rounded-xl bg-amber-500/10 px-4 py-3 text-sm leading-relaxed">{T.privacy[l]}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">{([["keep", T.keep, 60], ["perDay", T.perDay, 100], ["talkDay", T.talkDay, 500]] as const).map(([k, n, max]) => <label key={k} className="block text-sm"><span className="mb-1.5 block">{n[l]}</span><NumInput type="number" min="1" max={max} className={inputClass} value={s[k]} onChange={(e) => setS({ ...s, [k]: Math.max(1, Math.min(max, Number(e.target.value) || 1)) })} /></label>)}</div>
          <button type="button" className={cn(btnDanger, "mt-6")} onClick={async () => { if (!confirm(T.sure[l])) return; const r = await deepClear(); toast(r.ok ? T.cleared[l] : String(r.error), r.ok ? "ok" : "error"); }}>{T.clear[l]}</button>
        </Card>
      )}
      {dirty && <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-3"><span className="rounded-full bg-white px-4 py-2 text-sm shadow dark:bg-[#2A272E]">{T.unsaved[l]}</span><button type="button" disabled={busy} onClick={() => void save()} className={cn(btnPrimary, "shadow-lg")}>{T.save[l]}</button></div>}
    </div>
  );
}

function Runs({ l, s, kinds, focus, logOn, onExample }: { onExample: (d: Draft) => void; l: L; s: DeepSettings; kinds: DeepKind[]; focus: string | null; logOn: boolean }) {
  const [rows, setRows] = useState<Row[] | null>(null), [open, setOpen] = useState<string | null>(focus), [max, setMax] = useState(20), [k, setK] = useState("all"), [only, setOnly] = useState<"all" | "bad" | "tests">("all"), [names, setNames] = useState<Record<string, string>>({});
  const jobs = kinds.map((x) => `deep:${x}`).join(",");
  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("gen_events").select(SEL).in("job", jobs.split(",")).in("step", ["chain", "failed", "written", "gave-up"]).order("id", { ascending: false }).limit(600);
    setRows((data ?? []) as unknown as Row[]);
  }, [jobs]);
  useEffect(() => { void load(); const id = window.setInterval(() => { if (!document.hidden) void load(); }, 5000); return () => window.clearInterval(id); }, [load]);
  const runs = useMemo(() => group(rows ?? []), [rows]), ids = [...new Set(runs.map((r) => r.usr).filter((x): x is string => !!x))].slice(0, 100).join(",");
  useEffect(() => { if (ids) void supabaseBrowser().from("profiles").select("id, full_name, email").in("id", ids.split(",")).then(({ data }) => setNames(Object.fromEntries((data ?? []).map((p) => [p.id, p.full_name || p.email || ""])))); }, [ids]);
  const list = runs.filter((r) => (k === "all" || r.kind === k) && (only === "all" || (only === "bad" ? r.st === "bad" || r.st === "stop" || r.fails > 0 : r.test)));
  const chip = (on: boolean) => cn("min-h-10 rounded-full border px-3.5 text-sm", on ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15");
  return (
    <div className="space-y-3">
      {!logOn && <p className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm">{T.logOff[l]}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <select value={k} onChange={(e) => setK(e.target.value)} aria-label={T.tKind[l]} className={cn(inputClass, "w-auto max-w-full")}><option value="all">{T.every[l]}</option>{kinds.map((x) => <option key={x} value={x}>{KIND[x][l]}</option>)}</select>
        {(["all", "bad", "tests"] as const).map((x) => <button key={x} type="button" aria-pressed={only === x} onClick={() => setOnly(x)} className={chip(only === x)}>{T[x][l]}</button>)}
      </div>
      {rows && !list.length && <Card><p className="text-[15px] leading-relaxed">{T.none[l]}</p></Card>}
      <ul className="space-y-3">{list.slice(0, max).map((r) => (
        <li key={r.run} className="rounded-2xl border border-black/[0.08] bg-white dark:border-white/10 dark:bg-white/[0.03]">
          <button type="button" aria-expanded={open === r.run} onClick={() => setOpen(open === r.run ? null : r.run)} className="flex w-full flex-wrap items-start gap-x-4 gap-y-1 p-4 text-left">
            <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", r.st === "ok" ? "bg-emerald-500" : r.st === "run" ? "animate-pulse bg-[#C6A15B]" : "bg-red-500")} />
            <span className="min-w-0 flex-1 basis-56">
              <span className="block text-[15px] font-medium">{KIND[r.kind]?.[l] ?? r.kind}{r.style && ` · ${T.couture[l]}`}{r.test && <span className="ml-2 rounded-full bg-black/[0.06] px-2 py-0.5 text-xs font-normal dark:bg-white/10">{T.testTag[l]}</span>}</span>
              {r.subject && <span className="mt-0.5 line-clamp-2 block text-sm text-black/70 dark:text-white/70">{r.subject}</span>}
              <span className="mt-0.5 block text-[13px] text-black/60 dark:text-white/60">{new Date(r.at).toLocaleString(l, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}{r.lang && ` · ${r.lang.toUpperCase()}`}{r.usr && names[r.usr] && ` · ${names[r.usr]}`}</span>
            </span>
            <span className="text-[13px] leading-relaxed text-black/70 sm:text-right dark:text-white/70"><span className="block">{T.st[r.st][l]}{r.ms > 0 && ` · ${Math.round(r.ms / 1000)} s`}{r.fails > 0 && ` · ✕ ${r.fails}`}</span><span className="block font-mono [overflow-wrap:anywhere]">{r.model}</span>{r.tout > 0 && <span className="block">{r.tin.toLocaleString()} → {r.tout.toLocaleString()} token{r.cost != null && ` · $${r.cost.toFixed(4)}`}</span>}</span>
          </button>
          {open === r.run && <Detail l={l} r={r} s={s} onExample={onExample} />}
        </li>
      ))}</ul>
      {list.length > max && <button type="button" onClick={() => setMax(max + 30)} className={btnGhost}>{T.more[l]}</button>}
    </div>
  );
}

function Detail({ l, r, s, onExample }: { onExample: (d: Draft) => void; l: L; r: Run; s: DeepSettings }) {
  const toast = useToast(), [evs, setEvs] = useState<Ev[] | null>(null), live = r.st === "run";
  useEffect(() => {
    let on = true; const read = async () => { const { data } = await supabaseBrowser().from("gen_events").select("*").eq("detail->>run", r.run).order("id"); if (on) setEvs((data ?? []) as unknown as Ev[]); };
    void read(); if (!live) return () => { on = false; };
    const id = window.setInterval(() => void read(), 3000); return () => { on = false; window.clearInterval(id); };
  }, [r.run, live]);
  if (!evs) return <p className="px-4 pb-4 text-sm">…</p>;
  const text = String([...evs].reverse().find((e) => e.step === "written")?.detail?.raw ?? ""), k = s.kinds[r.kind], q = text && r.kind !== "talk" ? reportQuality(text, { lang: r.lang, words: k.words, sections: k.sections[0] }) : null;
  return (
    <div className="space-y-5 border-t border-black/[0.06] p-4 dark:border-white/10">
      {r.usr && <Link href={`/admin/users/${r.usr}`} className="inline-flex min-h-10 items-center text-sm text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]">{T.client[l]}</Link>}
      {q && <div className="flex items-center gap-4"><QualityMark q={q} big /><div className="text-sm leading-relaxed"><p className="font-medium">{T.quality[l]} · {q.words.toLocaleString()} {T.words[l]}</p>{q.weak.length > 0 && <p className="text-black/70 dark:text-white/70">{T.weak[l]}: {q.weak.slice(0, 3).map((x) => `${T.q[x.k]?.[l] ?? x.k} ${x.pts}/${x.of}`).join(" · ")}</p>}</div></div>}
      {text && <details className="rounded-xl border border-black/10 dark:border-white/10"><summary className="min-h-11 cursor-pointer px-4 py-2.5 text-[15px] font-medium">{T.text[l]}</summary><div className="max-h-[70vh] overflow-auto border-t border-black/[0.06] p-4 dark:border-white/10"><LongText text={text} /></div></details>}
      {text && r.kind !== "talk" && <button type="button" className={btnGhost} onClick={() => onExample({ kind: r.kind, lang: (["pl", "en", "it"].includes(r.lang) ? r.lang : l) as L, title: r.subject.slice(0, 120), body: text.slice(0, 12000) })}>{T.keepEx[l]}</button>}
      <Terminal evs={evs} t={TX[l]} toast={toast} live={live} lang={l} />
      <TokenFlow evs={evs} lang={l} words={q?.words ?? null} />
      <DetailedInfo evs={evs} L={l} toast={toast} />
    </div>
  );
}

function Models({ l, s, setS, kinds, kind }: { l: L; s: DeepSettings; setS: (f: (o: DeepSettings) => DeepSettings) => void; kinds: DeepKind[]; kind: (k: DeepKind, p: Partial<DeepKindCfg>) => void }) {
  const x = HX[l], [who, setWho] = useState<Record<string, string>>({});
  const best = async (put: (m: string[]) => void) => { const m = await optimizedModels(3); if (m.length) put(m); else alert(x.optNone); };
  return (
    <div className="space-y-5">
      <Card>
        <p className="mb-4 max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{T.allModelsH[l]}</p>
        <ModelList label={T.allModels[l]} list={s.models} set={(models) => setS((o) => ({ ...o, models }))} t={{ add: ADD[l] }} x={x} actions={<DefOpt x={x} onDef={() => setS((o) => ({ ...o, models: [] }))} onOpt={() => best((models) => setS((o) => ({ ...o, models })))} />} />
      </Card>
      {kinds.map((k) => (
        <Card key={k} title={KIND[k][l]}>
          <p className="mb-3 text-sm text-black/70 dark:text-white/70">{T.ownH[l]}</p>
          <ModelList label={T.ownModels[l]} list={s.kinds[k].models} set={(models) => kind(k, { models })} t={{ add: ADD[l] }} x={x} actions={<DefOpt x={x} onDef={() => kind(k, { models: [] })} onOpt={() => best((models) => kind(k, { models }))} />} />
          <button type="button" className={cn(btnGhost, "mt-4")} onClick={async () => { setWho((o) => ({ ...o, [k]: "…" })); const r = await deepChain({ kind: k, lang: l, style: false, q: "test", data: sample(k), cfg: s }); setWho((o) => ({ ...o, [k]: r.ok ? (r.chain ?? []).map((c, i) => `${i + 1}. ${c.m} (${c.billing})`).join("\n") : `✕ ${r.error}` })); }}>{T.chain[l]}</button>
          {who[k] && <p className="mt-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{who[k]}</p>}
        </Card>
      ))}
    </div>
  );
}

function Prompts({ l, s, setS, kinds, kind }: { l: L; s: DeepSettings; setS: (f: (o: DeepSettings) => DeepSettings) => void; kinds: DeepKind[]; kind: (k: DeepKind, p: Partial<DeepKindCfg>) => void }) {
  const b = (...ks: (keyof typeof T.b)[]) => ks.map((k) => ({ k, what: T.b[k][l] })), set = (k: "system" | "ask" | "talk" | "couture") => (v: string) => setS((o) => ({ ...o, [k]: v })), num = (v: string) => Number(v) || 0;
  const two = (label: string, v: [number, number], put: (x: [number, number]) => void) => <label className="col-span-2 block text-sm sm:col-span-1"><span className="mb-1.5 block">{label}</span><span className="flex gap-2"><NumInput type="number" className={inputClass} value={v[0]} onChange={(e) => put([num(e.target.value), v[1]])} /><NumInput type="number" aria-label={label} className={inputClass} value={v[1]} onChange={(e) => put([v[0], num(e.target.value)])} /></span></label>;
  const one = (label: string, v: number, put: (x: number) => void, step?: string) => <label className="block text-sm"><span className="mb-1.5 block">{label}</span><NumInput type="number" step={step} className={inputClass} value={v} onChange={(e) => put(num(e.target.value))} /></label>;
  return (
    <div className="space-y-5">
      <Card>
        <p className="max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{T.pLead[l]}</p><p className="mt-2 max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{PROMPT_LANG[l]}</p>
        <div className="mt-6 space-y-8">
          <PromptBox L={l} rows={10} label={T.pWho[l]} value={s.system} def={DEEP_SYSTEM} onChange={set("system")} braces={b("language", "sections", "words")} />
          <PromptBox L={l} rows={5} label={T.pAsk[l]} value={s.ask} def={DEEP_ASK} onChange={set("ask")} braces={b("brief", "couture", "subject", "member", "data")} need={["brief", "member", "data"]} />
          <PromptBox L={l} rows={4} label={T.pCout[l]} value={s.couture} def={DEEP_COUTURE} onChange={set("couture")} />
          <PromptBox L={l} rows={9} label={T.pTalk[l]} value={s.talk} def={DEEP_TALK} onChange={set("talk")} braces={b("language", "about", "styled", "words")} />
        </div>
      </Card>
      <h2 className="font-display text-2xl">{T.pKind[l]}</h2>
      {kinds.map((k) => { const c = s.kinds[k], d = DEEP_DEFAULT.kinds[k]; return (
        <details key={k} className="group rounded-2xl border border-black/[0.08] bg-white dark:border-white/10 dark:bg-white/[0.03]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden"><h3 className={cn("text-[17px] font-medium", !c.on && "opacity-50")}>{KIND[k][l]}</h3><span className="shrink-0 text-sm text-black/60 dark:text-white/60">{c.words[0]}–{c.words[1]} {T.words[l]} <span aria-hidden className="ml-1 inline-block transition group-open:rotate-180">▾</span></span></summary>
          <div className="border-t border-black/[0.06] p-5 dark:border-white/10">
          <label className="mb-4 flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-[15px]"><input type="checkbox" checked={c.on} onChange={(e) => kind(k, { on: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" />{T.on[l]}</label>
          {k !== "talk" && <PromptBox L={l} rows={4} label={T.pBrief[l]} value={c.brief === d.brief ? "" : c.brief} def={d.brief} onChange={(v) => kind(k, { brief: v || d.brief })} />}
          <div className="mt-5 grid grid-cols-2 items-end gap-4 lg:grid-cols-5">{two(T.wordsN[l], c.words, (words) => kind(k, { words }))}{k !== "talk" && two(T.sects[l], c.sections, (sections) => kind(k, { sections }))}{one(T.temp[l], c.temperature, (temperature) => kind(k, { temperature }), "0.05")}{one(T.tok[l], c.maxTokens, (maxTokens) => kind(k, { maxTokens }))}{one(T.minC[l], c.minChars, (minChars) => kind(k, { minChars }))}</div>
          </div>
        </details>
      ); })}
    </div>
  );
}

function Try({ l, s, kinds, onOpen, onExample }: { onExample: (d: Draft) => void; l: L; s: DeepSettings; kinds: DeepKind[]; onOpen: (run: string) => void }) {
  const [k, setK] = useState<DeepKind>(kinds[0]!), [lang, setLang] = useState<L>(l), [style, setStyle] = useState(false), [vb, setVb] = useState(false), [data, setData] = useState(() => JSON.stringify(sample(kinds[0]!), null, 1)), [q, setQ] = useState(""), [model, setModel] = useState(""), [busy, setBusy] = useState(false), [out, setOut] = useState<{ kind: "show" | "text" | "err"; text: string; head?: string; run?: string } | null>(null);
  const go = async (show: boolean) => {
    let d: unknown; try { d = JSON.parse(data); } catch { return setOut({ kind: "err", text: T.badJson[l] }); }
    setBusy(true); setOut(null);
    const x: DeepTest = { kind: k, lang, style, data: d, cfg: s, model: model.trim() || undefined, q: k === "talk" ? q.trim() || "What should I pay attention to?" : undefined, about: "tarot", variant: vb && k !== "talk" ? "b" : "a" }, r = await (show ? deepShow : deepTest)(x);
    setBusy(false);
    setOut(!r.ok ? { kind: "err", text: String(r.error), run: r.run } : show ? { kind: "show", text: `${r.system}\n\n────────\n\n${r.prompt}` } : { kind: "text", text: r.body ?? "", head: `${r.model} · ${Math.round((r.ms ?? 0) / 1000)} s`, run: r.run });
  };
  return (
    <Card>
      <p className="max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{T.tLead[l]}</p>
      <div className="mt-5 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-sm"><span className="mb-1.5 block">{T.tKind[l]}</span><select value={k} onChange={(e) => { const v = e.target.value as DeepKind; setK(v); setData(JSON.stringify(sample(v), null, 1)); }} className={inputClass}>{kinds.map((x) => <option key={x} value={x}>{KIND[x][l]}</option>)}</select></label>
        <label className="block text-sm"><span className="mb-1.5 block">{T.tLang[l]}</span><select value={lang} onChange={(e) => setLang(e.target.value as L)} className={inputClass}><option value="pl">Polski</option><option value="en">English</option><option value="it">Italiano</option></select></label>
        <label className="block text-sm"><span className="mb-1.5 block">{T.tModel[l]}</span><input value={model} onChange={(e) => setModel(e.target.value)} placeholder="gemini:gemini-flash-latest" className={inputClass} /></label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]"><input type="checkbox" checked={style} onChange={(e) => setStyle(e.target.checked)} className="h-5 w-5 accent-[#B08D57]" />{T.couture[l]}</label>
      </div>
      {k !== "talk" && <label className="mt-3 flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-[15px]"><input type="checkbox" checked={vb} onChange={(e) => setVb(e.target.checked)} className="h-5 w-5 accent-[#B08D57]" />{T.verB[l]}</label>}
      {k === "talk" && <label className="mt-4 block text-sm"><span className="mb-1.5 block">{T.tQ[l]}</span><input value={q} onChange={(e) => setQ(e.target.value)} className={inputClass} /></label>}
      <label className="mt-4 block text-sm"><span className="mb-1.5 block">{T.tData[l]}</span><textarea rows={9} spellCheck={false} value={data} onChange={(e) => setData(e.target.value)} className={cn(textareaClass, "font-mono text-[13px]")} /></label>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={() => void go(false)} className={btnPrimary}>{busy ? T.busy[l] : T.run[l]}</button><button type="button" disabled={busy} onClick={() => void go(true)} className={btnGhost}>{T.show[l]}</button></div>
      {out && <div className="mt-6 border-t border-black/[0.06] pt-5 dark:border-white/10">{out.head && <p className="mb-3 font-mono text-sm">{out.head}</p>}{out.run && <button type="button" onClick={() => onOpen(out.run!)} className={cn(btnGhost, "mr-3 mb-4")}>{T.diary[l]}</button>}{out.kind === "text" && k !== "talk" && <button type="button" onClick={() => onExample({ kind: k, lang, title: "", body: out.text.slice(0, 12000) })} className={cn(btnGhost, "mb-4")}>{T.keepEx[l]}</button>}{out.kind === "text" ? <LongText text={out.text} /> : <pre className={cn("max-h-[70vh] overflow-auto text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]", out.kind === "err" && "text-red-700 dark:text-red-300")}>{out.text}</pre>}</div>}
    </Card>
  );
}

type Call = { kind: string; model: string | null; ok: boolean; ms: number | null; tokens_in: number | null; tokens_out: number | null; cost_usd: number | null; est_usd: number | null };
function Stats({ l, kinds }: { l: L; kinds: DeepKind[] }) {
  const [rows, setRows] = useState<Call[] | null>(null), jobs = kinds.map((k) => `deep:${k}`).join(",");
  useEffect(() => { void supabaseBrowser().from("vision_calls").select("kind, model, ok, ms, tokens_in, tokens_out, cost_usd, est_usd").in("kind", jobs.split(",")).gte("at", new Date(Date.now() - 30 * 864e5).toISOString()).order("at", { ascending: false }).limit(1000).then(({ data }) => setRows((data ?? []) as unknown as Call[])); }, [jobs]);
  if (!rows) return <p className="text-sm">…</p>;
  if (!rows.length) return <Card><p className="text-[15px]">{T.nothing[l]}</p></Card>;
  const sum = (xs: Call[]) => { const ok = xs.filter((x) => x.ok), n = Math.max(1, ok.length), add = (k: "ms" | "tokens_in" | "tokens_out" | "cost_usd" | "est_usd") => ok.reduce((a, x) => a + Number(x[k] ?? 0), 0); return { calls: xs.length, ok: ok.length, pct: Math.round((ok.length / xs.length) * 100), sec: Math.round(add("ms") / n / 1000), tok: Math.round((add("tokens_in") + add("tokens_out")) / n), cost: add("cost_usd"), est: add("est_usd") }; };
  const by = (f: (x: Call) => string) => { const m = new Map<string, Call[]>(); for (const x of rows) m.set(f(x), [...(m.get(f(x)) ?? []), x]); return [...m].map(([k, v]) => ({ k, ...sum(v) })).sort((a, b) => b.ok - a.ok); }, all = sum(rows);
  const table = (title: string, list: ReturnType<typeof by>, name: (k: string) => string) => (
    <Card title={title}><ul className="divide-y divide-black/[0.06] dark:divide-white/10">{list.map((x) => <li key={x.k} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3"><span className="min-w-0 text-[15px] font-medium [overflow-wrap:anywhere]">{name(x.k)}</span><span className="text-sm text-black/70 tabular-nums dark:text-white/70">{x.ok}/{x.calls} ({x.pct}%) · {x.sec} s · {x.tok.toLocaleString()} token · ${x.cost.toFixed(3)}</span></li>)}</ul></Card>
  );
  return (
    <div className="space-y-5">
      <Card title={T.s30[l]}><dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">{([[T.sN, String(all.ok)], [T.sOk, `${all.pct}%`], [T.sMs, `${all.sec} s`], [T.sTok, all.tok.toLocaleString()], [T.sCost, `$${all.cost.toFixed(2)}`]] as const).map(([n, v]) => <div key={n.en}><dt className="text-sm text-black/65 dark:text-white/65">{n[l]}</dt><dd className="font-display text-3xl">{v}</dd></div>)}</dl><p className="mt-3 text-sm text-black/65 dark:text-white/65">${all.est.toFixed(2)} {T.sEst[l]}</p></Card>
      {table(T.byKind[l], by((x) => x.kind.slice(5)), (k) => KIND[k as DeepKind]?.[l] ?? k)}
      {table(T.byModel[l], by((x) => x.model ?? "?"), (k) => k)}
    </div>
  );
}
const ADD = w("Dodaj", "Add", "Aggiungi");
