"use client";
/**
 * Admin › AI › Generators › Problems (also in AI Venus Studio and Admin › HOV APP › AI): the AI jobs that are stuck,
 * waiting for a retry, failed, or need a refund. For each one: the terminal (every step of every writer, from
 * `gen_events`), the models tried with their settings and why they failed (with what to change and where), and the
 * actions: write again now, with one model only, tell the buyer, refund, mark handled. Below, the recovery rules
 * (ai_gen.recovery): passes, waits, time budget, who is told, automatic refund. Deep readings that failed are listed too
 * (they give the Venus Point back by themselves).
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { gl, type GenOrder, type GenSettings } from "@/lib/gen";
import { genNotify, genRefund, genResolve, genStart } from "@/lib/gen-client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ModelPicker, HX } from "./GenPolicyEditor";
import { TokenFlow } from "./TokenFlow";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass } from "./ui";
import { NumInput } from "@/components/ui/NumInput";

type Lang = "pl" | "en" | "it";
/** first = seconds a model may take to send its first word (0 = off); modelWait = most seconds per model; chainNow = the
 *  next writer starts at once; etaMin/etaMax = the minutes the buyer reads while the report is written. */
export type Recovery = { rounds: number; backoff: number[]; budget: number; warnUser: number; alertAdmin: number; autoRefund: boolean; adminEmails: string; mailUser: boolean; first: number; modelWait: number; chainNow: boolean; etaMin: number; etaMax: number };
export const RECOVERY_DEFAULT: Recovery = { rounds: 4, backoff: [2, 10, 30, 60], budget: 130, warnUser: 1, alertAdmin: 1, autoRefund: true, adminEmails: "", mailUser: true, first: 25, modelWait: 120, chainNow: true, etaMin: 3, etaMax: 10 };
export type Ev = { id: number; at: string; order_id: string | null; job: string; level: "info" | "ok" | "warn" | "error"; step: string; model: string | null; ms: number | null; msg: string | null; detail: Record<string, unknown> | null };

export const TX = {
  it: {
    d: { created: "Creato", paid: "Pagato", ready: "Pronto", took: "Durata", chars: "Caratteri", lang: "Lingua", pay: "Pagamento", noLog: "Ancora nessuna riga nel terminale (i report scritti prima del 20/12 non ne hanno; si riempie a ogni nuova scrittura).", info: "Info", infoT: "Info e terminale", strip: "{n} report con problemi: bloccati, in nuovo tentativo o non riusciti. Tocca per vederli." },
    title: "Problemi e stalli", lead: "Report e lavori dell’IA bloccati, in attesa di un nuovo tentativo, non riusciti o da rimborsare. L’app riprova da sola secondo le regole sotto; qui vedi tutto quello che è successo e puoi intervenire.",
    f: { open: "Da guardare", all: "Tutti con errori", deep: "Letture profonde", log: "Terminale di oggi" },
    k: { stuck: "Bloccati ora", retry: "In nuovo tentativo", failed: "Non riusciti", refund: "Rimborsi da fare", deep: "Letture fallite (7 gg)" },
    none: "Nessun problema. Tutto scorre.", status: "Stato", pass: "passaggio", next: "prossimo tentativo", now: "sta scrivendo", model: "modello", tries: "scrittori", buyer: "cliente",
    term: "Terminale", models: "Modelli provati", copy: "Copia il terminale", copied: "Copiato", live: "in diretta",
    a: { again: "Rielabora ora", only: "Rielabora con un modello", pick: "Scegli il modello", notify: "Avvisa il cliente", refund: "Rimborsa", resolve: "Segna come gestito", open: "Apri il report", sure: "Sicura?" },
    nk: { retry: "«Ci vuole più tempo, riproviamo»", failed: "«Ce ne stiamo occupando»", refund_due: "«Ti rimborsiamo»", refunded: "«Rimborso fatto»", ready: "«Il report è pronto»" },
    sent: "Inviato", done: "Fatto", err: "Errore",
    go: "Dove cambiare", goT: { keys: "Fornitori e chiavi", text: "Modelli di testo (catena «write»)", rules: "Regole IA (modelli, N, costo, ⚙ per modello)", product: "Questo prodotto (modelli, token, lunghezza)", log: "Registro di tutte le chiamate", lab: "Laboratorio di prova" },
    th: { model: "Modello", res: "Esito", time: "Tempo", set: "Impostazioni", why: "Cosa fare" },
    rec: "Regole di recupero", recL: "Valgono per tutti i report. Ogni passaggio prova tutta la catena dei modelli; uno scrittore lavora al massimo «budget» secondi e il successivo riparte dal modello dove si è fermato.",
    r: { first: "Attesa della prima parola (secondi, 0 = spento): se il modello non inizia a scrivere entro questo tempo si passa al prossimo", modelWait: "Attesa massima per modello (secondi) per scrivere tutto il report", chainNow: "Quando uno scrittore finisce il suo tempo, fai partire subito il successivo", etaMin: "Tempo mostrato al cliente: da (minuti)", etaMax: "a (minuti)", timesH: "Tempi", rounds: "Passaggi prima di arrendersi", backoff: "Attese tra i passaggi (minuti, separati da virgola)", budget: "Tempo di uno scrittore (secondi)", warnUser: "Avvisa il cliente dopo N passaggi falliti (0 = mai)", alertAdmin: "Avvisa gli admin dopo N passaggi falliti (0 = mai)", autoRefund: "Rimborso automatico dei Venus Point alla fine", mailUser: "E-mail al cliente (nuovo tentativo, rimborso)", adminEmails: "E-mail per gli avvisi (vuoto = tutti gli admin)" },
    save: "Salva le regole", reset: "Predefinito", saved: "Salvato",
    deepL: "Le letture profonde dell’app restituiscono da sole i Venus Point quando tutti i modelli falliscono. Qui vedi quali modelli hanno fallito e perché.",
    migr: "La tabella del terminale non c’è ancora: va applicata la migrazione 2026-12-20_gen_recovery.sql.",
  },
  en: {
    d: { created: "Created", paid: "Paid", ready: "Ready", took: "Took", chars: "Characters", lang: "Language", pay: "Payment", noLog: "No terminal lines yet (reports written before 20/12 have none; it fills at every new writing).", info: "Info", infoT: "Info and terminal", strip: "{n} reports with problems: stuck, trying again or failed. Tap to see them." },
    title: "Problems and stalls", lead: "Reports and AI jobs that are stuck, waiting for a new try, failed or to refund. The app tries again by itself with the rules below; here you see everything that happened and can step in.",
    f: { open: "To look at", all: "All with errors", deep: "Deep readings", log: "Today's terminal" },
    k: { stuck: "Stuck now", retry: "Trying again", failed: "Failed", refund: "Refunds to do", deep: "Failed readings (7 d)" },
    none: "No problems. Everything flows.", status: "Status", pass: "pass", next: "next try", now: "writing", model: "model", tries: "writers", buyer: "buyer",
    term: "Terminal", models: "Models tried", copy: "Copy the terminal", copied: "Copied", live: "live",
    a: { again: "Write again now", only: "Write again with one model", pick: "Choose the model", notify: "Tell the buyer", refund: "Refund", resolve: "Mark as handled", open: "Open the report", sure: "Sure?" },
    nk: { retry: "«It takes longer, we try again»", failed: "«We are on it»", refund_due: "«We will refund you»", refunded: "«Refund done»", ready: "«The report is ready»" },
    sent: "Sent", done: "Done", err: "Error",
    go: "Where to change it", goT: { keys: "Providers and keys", text: "Text models («write» chain)", rules: "AI rules (models, N, cost, ⚙ per model)", product: "This product (models, tokens, length)", log: "Log of every call", lab: "Test lab" },
    th: { model: "Model", res: "Result", time: "Time", set: "Settings", why: "What to do" },
    rec: "Recovery rules", recL: "They apply to every report. Each pass tries the whole model chain; one writer works at most «budget» seconds and the next goes on from the model where it stopped.",
    r: { first: "Wait for the first word (seconds, 0 = off): a model that has not started writing by then is skipped", modelWait: "Most seconds per model to write the whole report", chainNow: "When a writer runs out of time, start the next one at once", etaMin: "Time shown to the buyer: from (minutes)", etaMax: "to (minutes)", timesH: "Timing", rounds: "Passes before giving up", backoff: "Waits between passes (minutes, comma separated)", budget: "Time of one writer (seconds)", warnUser: "Tell the buyer after N failed passes (0 = never)", alertAdmin: "Alert the admins after N failed passes (0 = never)", autoRefund: "Give the Venus Point back by itself at the end", mailUser: "E-mails to the buyer (new try, refund)", adminEmails: "E-mails for the alerts (empty = every admin)" },
    save: "Save the rules", reset: "Default", saved: "Saved",
    deepL: "The app's deep readings give the Venus Point back by themselves when every model fails. Here you see which models failed and why.",
    migr: "The terminal table is not there yet: the migration 2026-12-20_gen_recovery.sql must be applied.",
  },
  pl: {
    d: { created: "Utworzono", paid: "Opłacono", ready: "Gotowe", took: "Czas", chars: "Znaki", lang: "Język", pay: "Płatność", noLog: "Brak linii w terminalu (raporty sprzed 20.12 ich nie mają; wypełnia się przy każdym nowym pisaniu).", info: "Info", infoT: "Info i terminal", strip: "{n} raportów z problemami: zablokowane, ponawiane lub nieudane. Dotknij, aby zobaczyć." },
    title: "Problemy i zastoje", lead: "Raporty i zadania AI, które utknęły, czekają na kolejną próbę, nie udały się albo wymagają zwrotu. Aplikacja ponawia sama według zasad poniżej; tutaj widzisz wszystko, co się stało, i możesz zareagować.",
    f: { open: "Do sprawdzenia", all: "Wszystkie z błędami", deep: "Głębokie odczyty", log: "Terminal z dziś" },
    k: { stuck: "Utknęły teraz", retry: "Ponawiane", failed: "Nieudane", refund: "Zwroty do zrobienia", deep: "Nieudane odczyty (7 dni)" },
    none: "Brak problemów. Wszystko działa.", status: "Stan", pass: "przebieg", next: "następna próba", now: "pisze", model: "model", tries: "pisarze", buyer: "klient",
    term: "Terminal", models: "Wypróbowane modele", copy: "Kopiuj terminal", copied: "Skopiowano", live: "na żywo",
    a: { again: "Napisz ponownie teraz", only: "Napisz ponownie jednym modelem", pick: "Wybierz model", notify: "Powiadom klienta", refund: "Zwrot", resolve: "Oznacz jako załatwione", open: "Otwórz raport", sure: "Na pewno?" },
    nk: { retry: "«Potrzeba więcej czasu, ponawiamy»", failed: "«Zajmujemy się tym»", refund_due: "«Zwrócimy pieniądze»", refunded: "«Zwrot wykonany»", ready: "«Raport gotowy»" },
    sent: "Wysłano", done: "Gotowe", err: "Błąd",
    go: "Gdzie to zmienić", goT: { keys: "Dostawcy i klucze", text: "Modele tekstu (łańcuch «write»)", rules: "Zasady AI (modele, N, koszt, ⚙ dla modelu)", product: "Ten produkt (modele, tokeny, długość)", log: "Dziennik wszystkich wywołań", lab: "Laboratorium testów" },
    th: { model: "Model", res: "Wynik", time: "Czas", set: "Ustawienia", why: "Co zrobić" },
    rec: "Zasady odzyskiwania", recL: "Dotyczą wszystkich raportów. Każdy przebieg próbuje cały łańcuch modeli; jeden pisarz pracuje najwyżej «budżet» sekund, a następny zaczyna od modelu, na którym tamten skończył.",
    r: { first: "Czekanie na pierwsze słowo (sekundy, 0 = wył.): model, który do tego czasu nie zacznie pisać, jest pomijany", modelWait: "Najdłuższy czas na model (sekundy) na napisanie raportu", chainNow: "Gdy pisarzowi skończy się czas, od razu uruchom następnego", etaMin: "Czas pokazywany klientowi: od (minut)", etaMax: "do (minut)", timesH: "Czasy", rounds: "Przebiegi przed poddaniem się", backoff: "Przerwy między przebiegami (minuty, po przecinku)", budget: "Czas jednego pisarza (sekundy)", warnUser: "Powiadom klienta po N nieudanych przebiegach (0 = nigdy)", alertAdmin: "Powiadom adminów po N nieudanych przebiegach (0 = nigdy)", autoRefund: "Automatyczny zwrot Venus Point na końcu", mailUser: "E-maile do klienta (ponowienie, zwrot)", adminEmails: "E-maile do powiadomień (puste = wszyscy admini)" },
    save: "Zapisz zasady", reset: "Domyślne", saved: "Zapisano",
    deepL: "Głębokie odczyty aplikacji same zwracają Venus Point, gdy wszystkie modele zawiodą. Tutaj widzisz, które modele zawiodły i dlaczego.",
    migr: "Tabeli terminala jeszcze nie ma: trzeba zastosować migrację 2026-12-20_gen_recovery.sql.",
  },
} as const;
type T = (typeof TX)[Lang];

/** What the admin can do about a provider message (the same rules as the writer). */
export function hintOf(msg: string, L: Lang): string {
  const H = {
    key: { it: "La chiave del servizio manca, è sbagliata o scaduta → Fornitori e chiavi.", en: "The service key is missing, wrong or expired → Providers and keys.", pl: "Brak klucza usługi, jest błędny lub wygasł → Dostawcy i klucze." },
    limit: { it: "Quota gratuita finita per ora: passa da sola. Oppure sposta il modello più in basso.", en: "Free quota used up for now: it passes by itself. Or move the model down.", pl: "Darmowy limit wyczerpany na razie: minie sam. Albo przesuń model niżej." },
    tokens: { it: "Modello che «pensa»: alza i token massimi (⚙ del modello) o metti ragionamento low.", en: "A thinking model: raise max tokens (⚙ of the model) or set thinking to low.", pl: "Model «myślący»: zwiększ maks. tokenów (⚙ modelu) lub ustaw myślenie na low." },
    short: { it: "Testo troppo corto: alza i token massimi o usa un modello più forte per questo report.", en: "Text too short: raise max tokens or use a stronger model for this report.", pl: "Tekst za krótki: zwiększ maks. tokenów lub użyj mocniejszego modelu." },
    slow: { it: "Troppo lento: metti prima un modello più veloce o alza l’attesa (⚙).", en: "Too slow: put a faster model first or raise the wait (⚙).", pl: "Za wolny: daj szybszy model na początek lub zwiększ czekanie (⚙)." },
    lang: { it: "Ha scritto in un’altra lingua: usa un modello che scrive bene questa lingua.", en: "It wrote in another language: use a model that writes this language well.", pl: "Pisał w innym języku: użyj modelu, który dobrze pisze w tym języku." },
    stop: { it: "Il server ha fermato lo scrittore (limite di tempo): metti prima modelli più veloci.", en: "The server stopped the writer (time limit): put faster models first.", pl: "Serwer zatrzymał pisarza (limit czasu): daj szybsze modele na początek." },
    other: { it: "Leggi il messaggio del fornitore; prova il modello nel Laboratorio.", en: "Read the provider's message; try the model in the Test lab.", pl: "Przeczytaj komunikat dostawcy; wypróbuj model w Laboratorium." },
  };
  const k = /\b40[13]\b|invalid.?api.?key|unauthori|permission|nokey/i.test(msg) ? "key" : /rate.?limit|429|quota|too many/i.test(msg) ? "limit" : /exhaust|output token|reasoning|more tokens/i.test(msg) ? "tokens" : /short/i.test(msg) ? "short" : /stopped|time limit/i.test(msg) ? "stop" : /timeout|\btime\b/i.test(msg) ? "slow" : /language/i.test(msg) ? "lang" : "other";
  return H[k][L];
}
const linkFor = (msg: string) => (/\b40[13]\b|invalid.?api.?key|unauthori|permission|nokey/i.test(msg) ? "/admin/ai?tab=providers" : "/admin/reports");

export const stale = (o: GenOrder) => o.status === "generating" && !!o.updated_at && Date.now() - new Date(o.updated_at).getTime() > 240_000;
const isOpen = (o: GenOrder) => !o.resolved_at && (o.status === "retry" || o.status === "failed" || stale(o) || !!o.refund_due);
const levelCls = { info: "text-sky-300", ok: "text-emerald-300", warn: "text-amber-300", error: "text-red-300" } as const;
const fmtT = (s: string) => new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function GenProblems({ g, onProduct, onRules, recovery, onRecovery, focus }: { g: GenSettings; onProduct?: (k: string) => void; onRules?: () => void; recovery?: Partial<Recovery>; onRecovery?: (r: Recovery) => Promise<void> | void; focus?: string | null }) {
  const lc = useLocale();
  const L = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lang;
  const t = TX[L];
  const x = HX[L];
  const toast = useToast();
  const [filter, setFilter] = useState<"open" | "all" | "deep" | "log">("open");
  const [rows, setRows] = useState<GenOrder[]>([]);
  const [open, setOpen] = useState<string | null>(focus ?? null);
  const [noTable, setNoTable] = useState(false);
  const [deep, setDeep] = useState<{ at: string; kind: string; model: string; error: string | null; ms: number | null }[]>([]);
  const [today, setToday] = useState<Ev[]>([]);
  const [aiErr, setAiErr] = useState<{ at: string; kind: string; model: string; error: string | null; ms: number | null }[]>([]);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const { data } = await sb.from("gen_orders").select("*").or("status.in.(paid,retry,failed,generating),error.not.is.null,refund_due.eq.true").order("updated_at", { ascending: false }).limit(150);
    setRows(((data as GenOrder[] | null) ?? []));
    const since = new Date(Date.now() - 7 * 86400_000).toISOString();
    const { data: dv } = await sb.from("vision_calls").select("at, kind, model, error, ms").like("kind", "deep:%").eq("ok", false).gte("at", since).order("at", { ascending: false }).limit(100);
    setDeep((dv as typeof deep | null) ?? []);
    // Every failed model call of the reports in the last 24 h, also when another model then wrote the report.
    const { data: ae } = await sb.from("vision_calls").select("at, kind, model, error, ms").like("kind", "gen:%").eq("ok", false).gte("at", new Date(Date.now() - 86400_000).toISOString()).order("at", { ascending: false }).limit(80);
    setAiErr((ae as typeof aiErr | null) ?? []);
    const { data: ev, error } = await sb.from("gen_events").select("*").gte("at", new Date(Date.now() - 86400_000).toISOString()).order("at", { ascending: false }).limit(300);
    setNoTable(!!error);
    setToday(((ev as Ev[] | null) ?? []));
  }, []);
  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 15000); return () => window.clearInterval(id); }, [load]);
  // «Terminal →» in Being written now: open that order and bring it into view (also when the tab is already open).
  useEffect(() => {
    if (!focus) return;
    setOpen(focus);
    const tm = window.setTimeout(() => document.getElementById(`gp-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    return () => window.clearTimeout(tm);
  }, [focus, rows.length]);

  const counts = useMemo(() => ({
    stuck: rows.filter(stale).length,
    retry: rows.filter((o) => o.status === "retry").length,
    failed: rows.filter((o) => o.status === "failed" && !o.resolved_at).length,
    refund: rows.filter((o) => o.refund_due).length,
    deep: deep.length,
  }), [rows, deep]);
  // The order opened from «Being written now» is always shown, even when it is not a problem.
  const shown = filter === "open" ? rows.filter((o) => isOpen(o) || o.id === open) : rows;

  return (
    <div className="space-y-5">
      <Card title={t.title}>
        <p className="text-sm text-black/60 dark:text-white/60">{t.lead}</p>
        {noTable && <p className="mt-3 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">{t.migr}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(Object.keys(t.k) as (keyof T["k"])[]).map((k) => (
            <div key={k} className={cn("rounded-xl border p-3", counts[k] ? "border-red-400/40 bg-red-500/[0.04]" : "border-black/10 dark:border-white/10")}>
              <p className="font-display text-2xl">{counts[k]}</p>
              <p className="text-[11px] text-black/55 dark:text-white/55">{t.k[k]}</p>
            </div>
          ))}
        </div>
        <div className="hov-scroll-x hov-tabs -mx-1 mt-4 flex gap-2 overflow-x-auto px-1">
          {(Object.keys(t.f) as (keyof T["f"])[]).map((k) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className={cn("h-9 shrink-0 rounded-full border px-3 text-xs whitespace-nowrap", filter === k ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{t.f[k]}</button>
          ))}
        </div>
      </Card>

      {(filter === "open" || filter === "all") && (
        shown.length ? (
          <ul className="space-y-3">
            {shown.map((o) => <ProblemRow key={o.id} o={o} g={g} t={t} x={x} L={L} open={open === o.id} toggle={() => setOpen(open === o.id ? null : o.id)} reload={load} toast={toast} onProduct={onProduct} onRules={onRules} />)}
          </ul>
        ) : <Card><p className="text-sm text-black/55 dark:text-white/55">{t.none}</p></Card>
      )}

      {(filter === "open" || filter === "all") && aiErr.length > 0 && (
        <Card title={AE.title[L]}>
          <p className="mb-3 text-sm text-black/60 dark:text-white/60">{AE.lead[L]}</p>
          <ul className="space-y-2">
            {aiErr.map((d, i) => (
              <li key={i} className="rounded-xl border border-red-400/30 p-3 text-xs">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-mono opacity-60">{new Date(d.at).toLocaleString([], { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span><b>{d.kind.replace(/^gen:/, "")}</b><code className="break-all">{d.model}</code>{d.ms != null && <span className="opacity-60">{Math.round(d.ms / 100) / 10} s</span>}</p>
                {d.error && <p className="mt-1 break-words text-red-700 dark:text-red-300">{d.error}</p>}
                {d.error && <p className="mt-1 text-black/65 dark:text-white/65">→ {hintOf(d.error, L)} <a href={linkFor(d.error)} className="underline">{t.go}</a></p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {filter === "deep" && (
        <Card>
          <p className="mb-3 text-sm text-black/60 dark:text-white/60">{t.deepL}</p>
          {!deep.length && <p className="text-sm text-black/55">{t.none}</p>}
          <ul className="divide-y divide-black/5 text-sm dark:divide-white/10">
            {deep.map((d, i) => (
              <li key={i} className="py-2.5">
                <p className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs opacity-60">{new Date(d.at).toLocaleString()}</span><b>{d.kind}</b><code className="text-xs">{d.model}</code></p>
                {d.error && <p className="mt-1 text-xs break-words text-red-600 dark:text-red-300">{d.error}</p>}
                {d.error && <p className="mt-0.5 text-xs text-black/60 dark:text-white/60">→ {hintOf(d.error, L)} <a href={linkFor(d.error)} className="underline">{t.go}</a></p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {filter === "log" && <Card><Terminal evs={[...today].reverse()} t={t} toast={toast} /></Card>}

      {onRecovery && <RecoveryCard value={{ ...RECOVERY_DEFAULT, ...(recovery ?? {}) }} save={onRecovery} t={t} />}
    </div>
  );
}

const TF = { all: { pl: "Wszystko", en: "All", it: "Tutto" }, tokens: { pl: "Tokeny", en: "Tokens", it: "Token" }, bad: { pl: "Problemy", en: "Problems", it: "Problemi" }, find: { pl: "Szukaj w terminalu", en: "Search the terminal", it: "Cerca nel terminale" }, save: { pl: "Zapisz .txt", en: "Save .txt", it: "Salva .txt" } } as const;
/** The terminal of the writers: filters, search, copy, save; the time since the first line on the right of the clock; every line opens its data. */
export function Terminal({ evs, t, toast, live, lang = "it" }: { evs: Ev[]; t: T; toast: (s: string) => void; live?: boolean; lang?: Lang }) {
  const [only, setOnly] = useState<"all" | "tokens" | "bad">("all");
  const [q, setQ] = useState("");
  const shown = evs.filter((e) => (only === "all" || (only === "bad" ? e.level === "warn" || e.level === "error" : /tokens|cut|try|written|retry-model|language/.test(e.step))) && (!q || `${e.step} ${e.model ?? ""} ${e.msg ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  const t0 = evs[0] ? new Date(evs[0].at).getTime() : 0;
  const data = (e: Ev) => { const { hint: _h, raw: _r, prompt: _p, system: _s, thinking: _t, ...d } = (e.detail ?? {}) as Record<string, unknown>; return Object.keys(d).length ? JSON.stringify(d, null, 1) : ""; };
  const text = evs.map((e) => `${fmtT(e.at)} ${e.level.toUpperCase().padEnd(5)} ${e.step}${e.model ? ` [${e.model}]` : ""}${e.ms != null ? ` ${Math.round(e.ms / 100) / 10}s` : ""} ${e.msg ?? ""}`).join("\n");
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase">{t.term}{live && <span className="flex items-center gap-1 text-[10px] font-normal normal-case text-emerald-600 dark:text-emerald-400"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />{t.live}</span>}</p>
        <button type="button" className="text-[11px] underline-offset-2 hover:underline" onClick={() => { void navigator.clipboard?.writeText(text); toast(t.copied); }}>{t.copy}</button>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {(["all", "tokens", "bad"] as const).map((k) => <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={cn("min-h-8 rounded-full border px-3 text-xs", only === k ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>{TF[k][lang]}</button>)}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={TF.find[lang]} aria-label={TF.find[lang]} className="h-8 min-w-0 flex-1 basis-40 rounded-full border border-black/10 bg-transparent px-3 text-xs dark:border-white/15" />
        <button type="button" className="min-h-8 px-2 text-xs underline-offset-2 hover:underline" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = "house-of-venus-terminal.txt"; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 5000); }}>{TF.save[lang]}</button>
      </div>
      <div className="max-h-[520px] overflow-auto rounded-xl bg-[#0c0910] p-3 font-mono text-[11.5px] leading-[1.55] text-[#d9cfe3]">
        {!evs.length && <p className="opacity-50">—</p>}
        {shown.map((e) => (
          <div key={e.id} className="break-words whitespace-pre-wrap">
            <span className="opacity-50">{fmtT(e.at)}</span> <span className={cn("font-semibold", levelCls[e.level])}>{e.level.toUpperCase().padEnd(5)}</span> <span className="text-[#e6c98c]">{e.step}</span>{e.model ? <span className="text-violet-300"> [{e.model}]</span> : null}{e.ms != null ? <span className="opacity-60"> {Math.round(e.ms / 100) / 10}s</span> : null} {e.msg}
            {typeof e.detail?.hint === "string" ? <span className="block pl-4 text-amber-200/80">↳ {String(e.detail.hint)}</span> : null}
            {data(e) && <details className="pl-4"><summary className="cursor-pointer text-[11px] text-white/45 hover:text-white/80">+{Math.round((new Date(e.at).getTime() - t0) / 100) / 10} s · {"{…}"}</summary><span className="block pb-1 text-[11px] text-sky-200/75">{data(e)}</span></details>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ProblemRow({ o, g, t, x, L, open, toggle, reload, toast, onProduct, onRules }: { o: GenOrder; g: GenSettings; t: T; x: (typeof HX)[Lang]; L: Lang; open: boolean; toggle: () => void; reload: () => Promise<void>; toast: (s: string) => void; onProduct?: (k: string) => void; onRules?: () => void }) {
  const title = gl(g.products[o.product]?.title, L) || o.product;
  const st = stale(o) ? "stuck" : o.status;
  return (
    <li id={`gp-${o.id}`} className={cn("scroll-mt-24 rounded-2xl border bg-white dark:bg-[#17151A]", o.refund_due || st === "stuck" ? "border-red-400/50" : o.status === "retry" ? "border-amber-400/50" : "border-black/10 dark:border-white/10")}>
      <button type="button" onClick={toggle} className="flex w-full flex-wrap items-center gap-2 p-4 text-left">
        <b>#{o.number}</b><span className="min-w-0 truncate">{title}</span>
        <StatusPill o={o} t={t} />
        {o.refund_due && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] text-white">{t.k.refund}</span>}
        {o.is_test && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">test</span>}
        <span className="w-full text-xs text-black/55 dark:text-white/55">
          {t.buyer}: {o.email ?? "—"} · {o.method} {o.method === "credits" ? `${o.credits} VP` : `${o.price} ${o.currency}`} · {t.pass} {(o.rounds ?? 0) + (o.status === "retry" || o.status === "generating" ? 1 : 0)} · {t.tries} {o.tries ?? 0}
          {o.next_at && o.status === "retry" ? ` · ${t.next} ${new Date(o.next_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
          {o.cur_model && o.status === "generating" ? ` · ${t.now}: ${o.cur_model}` : ""}
        </span>
        {o.error && <span className="w-full truncate text-xs text-red-600 dark:text-red-300">{o.error}</span>}
      </button>
      {open && <div className="border-t border-black/5 p-4 dark:border-white/10"><OrderDetail o={o} g={g} reload={reload} onProduct={onProduct} onRules={onRules} /></div>}
    </li>
  );
}

/** How long it has been writing (or since it was paid): «12 min», «3 h 05». */
export function since(iso: string | null | undefined) {
  if (!iso) return "";
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** The state of an order, with «stuck for 3 h 05» when a writer stopped answering. */
export function StatusPill({ o, t: t0 }: { o: GenOrder; t?: T }) {
  const lc = useLocale();
  const t = t0 ?? TX[(["pl", "en", "it"].includes(lc) ? lc : "en") as Lang];
  const st = stale(o) ? "stuck" : o.status;
  const label = st === "stuck" ? `${t.k.stuck} · ${since(o.updated_at)}` : o.status === "generating" ? `${o.status} · ${since(o.updated_at)}` : o.status;
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px]", st === "stuck" || o.status === "failed" ? "bg-red-500/15 text-red-700 dark:text-red-300" : o.status === "retry" ? "bg-amber-500/15 text-amber-800 dark:text-amber-200" : o.status === "generating" ? "bg-sky-500/15 text-sky-800 dark:text-sky-200" : "bg-black/5 dark:bg-white/10")}>{label}</span>;
}

/**
 * Everything about one order (also while it is being written): actions, models tried with their settings and why they
 * failed, the live terminal, where to change things. Used by Problems and by the «Info» of every order in Orders.
 */
export function OrderDetail({ o, g, reload, onProduct, onRules, tech = false }: { /** Open on «Technical». */ tech?: boolean; o: GenOrder; g: GenSettings; reload: () => Promise<void> | void; onProduct?: (k: string) => void; onRules?: () => void }) {
  const lc = useLocale();
  const L = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lang;
  const t = TX[L];
  const x = HX[L];
  const toast = useToast();
  const open = true;
  const [evs, setEvs] = useState<Ev[]>([]);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState(false);
  // «Simple» (default): what is happening, in plain words, and the attempts; «Technical»: everything as before.
  const [view, setView] = useState<"simple" | "tech">(tech ? "tech" : "simple");
  const [kind, setKind] = useState<keyof T["nk"]>(o.refund_due ? "refund_due" : o.status === "retry" ? "retry" : "failed");
  const loadEv = useCallback(async () => {
    const { data } = await supabaseBrowser().from("gen_events").select("*").eq("order_id", o.id).order("at").limit(500);
    setEvs((data as Ev[] | null) ?? []);
  }, [o.id]);
  useEffect(() => {
    if (!open) return;
    void loadEv();
    const id = window.setInterval(() => void loadEv(), 5000);
    return () => window.clearInterval(id);
  }, [open, loadEv]);
  const act = async (f: () => Promise<{ ok: boolean; error?: string }>, msg: string) => { setBusy(true); const r = await f(); setBusy(false); toast(r.ok ? msg : `${t.err}: ${r.error ?? ""}`); await reload(); void loadEv(); };

  // The models tried: one line per «try», with its result.
  const tried = useMemo(() => {
    const out: { model: string; set: string; res: "ok" | "error" | "running"; ms: number | null; msg: string }[] = [];
    for (const e of evs) {
      if (e.step === "try" && e.model) out.push({ model: e.model, set: e.msg?.split(" · ").slice(1).join(" · ") ?? "", res: "running", ms: null, msg: "" });
      const last = [...out].reverse().find((r) => r.model === e.model && r.res === "running");
      if (last && (e.step === "failed" || e.step === "written")) { last.res = e.step === "written" ? "ok" : "error"; last.ms = e.ms; last.msg = e.msg ?? ""; }
      if (last && e.step === "stopped") { last.res = "error"; last.msg = e.msg ?? "stopped"; }
    }
    return out;
  }, [evs]);
  const chain = (evs.find((e) => e.step === "chain")?.detail?.chain as { m: string }[] | undefined)?.map((c) => c.m) ?? [];
  // Tokens: sent to every model tried (estimate from the prompt when the model did not say), received from the ones that wrote.
  const tok = useMemo(() => {
    let sent = 0, got = 0, real = 0;
    for (const e of evs) {
      const d = (e.detail ?? {}) as Record<string, unknown>;
      if (e.step === "try") sent += Number(d.tokensInEst) || 0;
      if (e.step === "written") { real += Number(d.tokensIn) || 0; got += Number(d.tokensOut) || 0; }
    }
    return { sent, got, real };
  }, [evs]);
  const TK = { pl: ["Tokeny wysłane (wszystkie próby, szac.)", "Tokeny otrzymane", "Próby"], en: ["Tokens sent (all tries, est.)", "Tokens received", "Tries"], it: ["Token inviati (tutti i tentativi, stima)", "Token ricevuti", "Tentativi"] }[L] as [string, string, string];

  const fmt = (v?: string | null) => (v ? new Date(v).toLocaleString([], { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—");
  const took = o.ready_at && o.paid_at ? Math.round((new Date(o.ready_at).getTime() - new Date(o.paid_at).getTime()) / 1000) : null;
  const tookTxt = took == null ? null : took < 120 ? `${took} s` : took < 7200 ? `${Math.round(took / 60)} min` : `${Math.floor(took / 3600)} h ${String(Math.round((took % 3600) / 60)).padStart(2, "0")}`;
  const facts: [string, React.ReactNode][] = [
    [t.status, <StatusPill key="s" o={o} t={t} />],
    [t.d.created, fmt(o.created_at)], [t.d.paid, fmt(o.paid_at)], [t.d.ready, fmt(o.ready_at)],
    [t.d.took, tookTxt ?? (o.status === "generating" ? `${since(o.updated_at)} …` : "—")],
    [t.model, o.model ?? o.cur_model ?? "—"], [t.d.chars, o.body ? `${o.body.length.toLocaleString()}` : "—"],
    [t.tries, `${o.tries ?? 0} · ${t.pass} ${o.rounds ?? 0}`], [t.buyer, o.email ?? "—"],
    [TK[0], tok.sent ? `~${tok.sent.toLocaleString()}${tok.real ? ` · ${tok.real.toLocaleString()} ✓` : ""}` : "—"], [TK[1], tok.got ? tok.got.toLocaleString() : "—"],
    [t.d.lang, o.lang], [t.d.pay, `${o.method} ${o.method === "credits" ? `${o.credits} VP` : `${o.price} ${o.currency}`}${o.is_test ? " · test" : ""}`],
  ];
  const SX = {
    it: { simple: "Semplice", tech: "Tecnica", gen: (n: number, of: number, m: string, ago: string) => `L'IA sta scrivendo questo report adesso: sta provando il modello ${n} di ${of} (${m}), da ${ago}. Non serve fare nulla.`, paid: "Pagato: lo scrittore parte entro un minuto.", retry: (at: string) => `Il primo giro non è riuscito. House of Venus riprova da sola${at ? ` alle ${at}` : ""}: non serve fare nulla, a meno che non vuoi riprovare subito.`, ready: (took: string, m: string) => `Pronto${took ? ` in ${took}` : ""}, scritto da ${m}. Il cliente l'ha ricevuto.`, failed: "Non è riuscito: nessun modello ha scritto il report. Puoi riprovare, scegliere un modello o rimborsare.", refunded: "Rimborsato: il cliente ha riavuto quanto pagato.", pending: "In attesa del pagamento.", why: "Perché ha fallito l'ultimo modello" },
    en: { simple: "Simple", tech: "Technical", gen: (n: number, of: number, m: string, ago: string) => `The AI is writing this report right now: it is trying model ${n} of ${of} (${m}), for ${ago}. Nothing to do.`, paid: "Paid: the writer starts within a minute.", retry: (at: string) => `The first round did not work. House of Venus tries again by itself${at ? ` at ${at}` : ""}: nothing to do, unless you want to retry now.`, ready: (took: string, m: string) => `Ready${took ? ` in ${took}` : ""}, written by ${m}. The buyer got it.`, failed: "It did not work: no model wrote the report. You can retry, pick a model or refund.", refunded: "Refunded: the buyer got the payment back.", pending: "Waiting for the payment.", why: "Why the last model failed" },
    pl: { simple: "Prosto", tech: "Technicznie", gen: (n: number, of: number, m: string, ago: string) => `AI pisze teraz ten raport: próbuje modelu ${n} z ${of} (${m}), od ${ago}. Nic nie trzeba robić.`, paid: "Opłacone: pisarz startuje w ciągu minuty.", retry: (at: string) => `Pierwsza runda się nie udała. Dom spróbuje sam${at ? ` o ${at}` : ""}: nic nie trzeba robić, chyba że chcesz spróbować od razu.`, ready: (took: string, m: string) => `Gotowe${took ? ` w ${took}` : ""}, napisał ${m}. Klient je otrzymał.`, failed: "Nie udało się: żaden model nie napisał raportu. Możesz spróbować ponownie, wybrać model albo zwrócić.", refunded: "Zwrócone: klient odzyskał płatność.", pending: "Czeka na płatność.", why: "Dlaczego ostatni model zawiódł" },
  }[L]!;
  const lastErr = [...tried].reverse().find((r) => r.res === "error");
  const plain = o.status === "generating" ? SX.gen((o.chain_pos ?? 0) + 1, Math.max(chain.length, (o.chain_pos ?? 0) + 1), o.cur_model ?? "…", since(o.updated_at) || "0 min")
    : o.status === "paid" ? SX.paid
    : o.status === "retry" ? SX.retry(o.next_at ? new Date(o.next_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "")
    : o.status === "ready" ? SX.ready(tookTxt ?? "", o.model ?? "—")
    : o.status === "refunded" ? SX.refunded
    : o.status === "pending" ? SX.pending
    : SX.failed;
  return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["simple", "tech"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={cn("h-8 rounded-full border px-3 text-xs", view === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#EDE8E0] dark:bg-[#EDE8E0] dark:text-[#17151A]" : "border-black/10 dark:border-white/15")}>{SX[k]}</button>
            ))}
          </div>
          <div className={cn("rounded-xl border-l-4 p-4 text-sm leading-relaxed", o.status === "ready" ? "border-emerald-500 bg-emerald-500/[0.06]" : o.status === "failed" ? "border-red-500 bg-red-500/[0.06]" : o.status === "retry" ? "border-amber-500 bg-amber-500/[0.07]" : "border-[#B08D57] bg-[#B08D57]/[0.06]")}>
            <p>{plain}</p>
            {view === "simple" && lastErr && o.status !== "ready" && <p className="mt-2 text-xs text-black/70 dark:text-white/70"><b>{SX.why}:</b> {hintOf(lastErr.msg, L)}</p>}
          </div>
          {view === "tech" && <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-black/[0.03] p-3 text-xs sm:grid-cols-4 dark:bg-white/5">
            {facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[10px] tracking-[0.1em] text-black/50 uppercase dark:text-white/50">{k}</dt><dd className="mt-0.5 font-mono [overflow-wrap:anywhere]">{v}</dd></div>)}
          </dl>}
          {tried.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] tracking-[0.1em] text-black/50 uppercase dark:text-white/50">{TK[2]} · {tried.length}</p>
              <ol className="space-y-1">
                {tried.map((r, i) => (
                  <li key={i} className={cn("flex flex-wrap items-baseline gap-x-2 rounded-lg border-l-4 px-3 py-1.5 text-xs", r.res === "ok" ? "border-emerald-500 bg-emerald-500/[0.07]" : r.res === "error" ? "border-red-500 bg-red-500/[0.06]" : "border-amber-500 bg-amber-500/[0.08]")}>
                    <span className="font-mono text-black/50 dark:text-white/50">{i + 1}.</span>
                    <span className="min-w-0 truncate font-mono">{r.model}</span>
                    <span className={cn("font-semibold", r.res === "ok" ? "text-emerald-700 dark:text-emerald-300" : r.res === "error" ? "text-red-700 dark:text-red-300" : "text-amber-800 dark:text-amber-300")}>{r.res === "ok" ? "✓" : r.res === "error" ? "✕" : "…"}</span>
                    {r.ms != null && <span className="text-black/50 dark:text-white/50">{Math.round(r.ms / 1000)} s</span>}
                    {r.msg && <span className="w-full break-words text-black/65 dark:text-white/65">{r.msg}</span>}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {o.error && <p className="rounded-lg bg-red-500/[0.06] p-3 text-xs break-words text-red-700 dark:text-red-300">{o.error}</p>}
          {!evs.length && <p className="text-xs text-black/55 dark:text-white/55">{t.d.noLog}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className={btnPrimary} onClick={() => void act(() => genStart(o.id, true), t.done)}>{t.a.again}</button>
            <button type="button" disabled={busy} className={btnGhost} onClick={() => setPick(true)}>{t.a.only}</button>
            {o.status !== "refunded" && <button type="button" disabled={busy} className={btnDanger} onClick={() => confirm(t.a.sure) && void act(() => genRefund(o.id), t.done)}>{t.a.refund}</button>}
            <button type="button" disabled={busy} className={btnGhost} onClick={() => void act(() => genResolve(o.id, true), t.done)}>{t.a.resolve}</button>
            <a href={`/${L}/account/reports/${o.id}`} target="_blank" rel="noreferrer" className={btnGhost}>{t.a.open} ↗</a>
          </div>
          {pick && <ModelPicker prov0={(chain[0] ?? "ovh").split(":")[0] || "ovh"} x={x} onClose={() => setPick(false)} onPick={(m) => { setPick(false); void act(() => genStart(o.id, true, m), `${t.done}: ${m}`); }} />}
          {chain.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {chain.map((m) => <button key={m} type="button" disabled={busy} onClick={() => void act(() => genStart(o.id, true, m), `${t.done}: ${m}`)} className="rounded-full border border-black/10 px-2.5 py-1 font-mono text-[11px] hover:border-[#B08D57] dark:border-white/15">↻ {m}</button>)}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <select className={cn(inputClass, "h-10 w-auto")} value={kind} onChange={(e) => setKind(e.target.value as keyof T["nk"])}>
              {(Object.keys(t.nk) as (keyof T["nk"])[]).map((k) => <option key={k} value={k}>{t.nk[k]}</option>)}
            </select>
            <button type="button" disabled={busy} className={btnGhost} onClick={() => void act(() => genNotify(o.id, kind), t.sent)}>{t.a.notify}</button>
          </div>

          {view === "tech" && (<>
          {tried.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase">{t.models}</p>
              <ul className="space-y-2">
                {tried.map((r, i) => (
                  <li key={i} className={cn("rounded-xl border p-3 text-xs", r.res === "ok" ? "border-emerald-500/30" : r.res === "error" ? "border-red-400/40" : "border-sky-400/40")}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={cn("font-semibold", r.res === "ok" ? "text-emerald-600" : r.res === "error" ? "text-red-600" : "text-sky-600")}>{r.res === "ok" ? "✓" : r.res === "error" ? "✗" : "…"}</span>
                      <span className="min-w-0 font-mono break-all">{r.model}</span>
                      {r.ms != null && <span className="ml-auto text-black/55 dark:text-white/55">{Math.round(r.ms / 100) / 10} s</span>}
                    </div>
                    {r.set && <p className="mt-1 break-words text-black/55 dark:text-white/55">{r.set}</p>}
                    {r.res === "error" && r.msg && <p className="mt-1 break-words text-red-700 dark:text-red-300">{r.msg.slice(0, 300)}</p>}
                    {r.res === "error" && <p className="mt-1 text-black/70 dark:text-white/70">→ {hintOf(r.msg, L)} <a href={linkFor(r.msg)} className="underline">{t.go}</a></p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <TokenFlow evs={evs} lang={L} words={o.body ? o.body.split(/\s+/).filter(Boolean).length : null} />
          <Terminal evs={evs} t={t} toast={toast} live={o.status === "generating" || o.status === "retry"} lang={L} />
          <DetailedInfo evs={evs} L={L} toast={toast} />
          </>)}

          <div>
            <p className="mb-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase">{t.go}</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <a className={btnGhost} href="/admin/ai?tab=providers">{t.goT.keys}</a>
              <a className={btnGhost} href="/admin/ai?tab=text">{t.goT.text}</a>
              {onRules && <button type="button" className={btnGhost} onClick={onRules}>{t.goT.rules}</button>}
              {onProduct && <button type="button" className={btnGhost} onClick={() => onProduct(o.product)}>{t.goT.product}</button>}
              <a className={btnGhost} href="/admin/ai?tab=log">{t.goT.log}</a>
              <a className={btnGhost} href="/admin/ai?tab=lab">{t.goT.lab}</a>
            </div>
          </div>
        </div>
  );
}

function RecoveryCard({ value, save, t }: { value: Recovery; save: (r: Recovery) => Promise<void> | void; t: T }) {
  const [v, setV] = useState<Recovery>(value);
  const [bo, setBo] = useState(value.backoff.join(", "));
  const num = (k: "rounds" | "budget" | "warnUser" | "alertAdmin" | "first" | "modelWait" | "etaMin" | "etaMax", label: string, min: number, max: number) => (
    <label className="block"><span className={labelClass}>{label}</span><NumInput type="number" min={min} max={max} className={inputClass} value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} /></label>
  );
  const sw = (k: "autoRefund" | "mailUser" | "chainNow", label: string) => (
    <label className="flex items-center gap-3 py-1 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.checked })} />{label}</label>
  );
  return (
    <Card title={t.rec}>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.recL}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {num("rounds", t.r.rounds, 1, 10)}
        <label className="block"><span className={labelClass}>{t.r.backoff}</span><input className={inputClass} value={bo} onChange={(e) => { setBo(e.target.value); setV({ ...v, backoff: e.target.value.split(/[,;\s]+/).map(Number).filter((n) => n > 0) }); }} /></label>
        {num("budget", t.r.budget, 40, 380)}
        <p className="pt-2 text-[11px] font-semibold tracking-[0.14em] text-black/50 uppercase sm:col-span-2 dark:text-white/50">{t.r.timesH}</p>
        {num("first", t.r.first, 0, 90)}
        {num("modelWait", t.r.modelWait, 20, 140)}
        <div className="sm:col-span-2">{sw("chainNow", t.r.chainNow)}</div>
        {num("etaMin", t.r.etaMin, 1, 60)}
        {num("etaMax", t.r.etaMax, 1, 120)}
        {num("warnUser", t.r.warnUser, 0, 10)}
        {num("alertAdmin", t.r.alertAdmin, 0, 10)}
        <label className="block sm:col-span-2"><span className={labelClass}>{t.r.adminEmails}</span><input className={inputClass} value={v.adminEmails} placeholder="hov@houseofvenus.pl, …" onChange={(e) => setV({ ...v, adminEmails: e.target.value })} /></label>
      </div>
      <div className="mt-3">{sw("autoRefund", t.r.autoRefund)}{sw("mailUser", t.r.mailUser)}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={() => void save(v)}>{t.save}</button>
        <button type="button" className={btnGhost} onClick={() => { setV(RECOVERY_DEFAULT); setBo(RECOVERY_DEFAULT.backoff.join(", ")); void save(RECOVERY_DEFAULT); }}>{t.reset}</button>
      </div>
    </Card>
  );
}

const DI = {
  title: { pl: "Szczegółowe informacje", en: "Detailed info", it: "Info dettagliate" },
  lead: { pl: "Co dokładnie wysłano do modelu, co odpowiedział przed ułożeniem w raport, jego rozumowanie (jeśli je wysyła) i tokeny.", en: "What was really sent to the model, what it answered before the layout, its reasoning (when it sends it) and the tokens.", it: "Cosa è stato davvero mandato al modello, cosa ha risposto prima dell'impaginazione, il suo ragionamento (se lo manda) e i token." },
  system: { pl: "Prompt systemowy", en: "System prompt", it: "Prompt di sistema" },
  prompt: { pl: "Wysłany prompt (dane osoby i liczby)", en: "Prompt sent (the person's data and numbers)", it: "Prompt inviato (dati della persona e numeri)" },
  raw: { pl: "Odpowiedź modelu (surowa, przed układem)", en: "Model answer (raw, before the layout)", it: "Risposta del modello (grezza, prima dell'impaginazione)" },
  thinking: { pl: "Rozumowanie modelu", en: "Model reasoning", it: "Ragionamento del modello" },
  none: { pl: "Ten model nie wysłał rozumowania.", en: "This model sent no reasoning.", it: "Questo modello non ha mandato il ragionamento." },
  explain: { pl: "„Wyjaśnij prosto”", en: "«Explain it simply»", it: "«Spiegamelo semplice»" },
  asked: { pl: "Pytanie", en: "Question", it: "Domanda" },
  part: { pl: "Fragment", en: "Part", it: "Parte" },
  answer: { pl: "Odpowiedź", en: "Answer", it: "Risposta" },
  copy: { pl: "Kopiuj", en: "Copy", it: "Copia" },
  copied: { pl: "Skopiowano", en: "Copied", it: "Copiato" },
  old: { pl: "Brak zapisu: ten raport napisano przed tą funkcją (zapisuje się od 21/12).", en: "Nothing saved: this report was written before this feature (saved from 21/12).", it: "Niente di salvato: questo report è stato scritto prima di questa funzione (si salva dal 21/12)." },
  tokens: { pl: "Tokeny wej./wyj.", en: "Tokens in/out", it: "Token in/out" },
  finish: { pl: "Koniec", en: "Finish", it: "Fine" },
  chars: { pl: "znaków w raporcie", en: "characters in the report", it: "caratteri nel report" },
} as const;

/** What the writer really sent and received for this order (gen_events «chain», «written», «explain», «ask»). */
export function DetailedInfo({ evs, L, toast }: { evs: Ev[]; L: Lang; toast: (s: string) => void }) {
  const chain = [...evs].reverse().find((e) => e.step === "chain" && e.detail?.prompt);
  const done = [...evs].reverse().find((e) => e.step === "written" && e.detail?.raw);
  const ex = evs.filter((e) => (e.step === "explain" || e.step === "ask") && e.detail?.answer);
  const box = (label: string, text: unknown) => {
    const v = typeof text === "string" ? text : "";
    return (
      <details className="rounded-xl border border-black/10 dark:border-white/10">
        <summary className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-medium">{label}<span className="font-mono text-[10px] text-black/45 dark:text-white/45">{v.length.toLocaleString()}</span></summary>
        <div className="border-t border-black/5 p-3 dark:border-white/10">
          <button type="button" className="mb-2 text-[11px] underline" onClick={() => { void navigator.clipboard?.writeText(v); toast(DI.copied[L]); }}>{DI.copy[L]}</button>
          <pre className="max-h-[360px] overflow-auto rounded-lg bg-[#0c0910] p-3 font-mono text-[11px] leading-[1.5] whitespace-pre-wrap text-[#d9cfe3]">{v || "—"}</pre>
        </div>
      </details>
    );
  };
  return (
    <div className="rounded-2xl border border-[#B08D57]/30 p-3">
      <p className="text-[11px] font-semibold tracking-[0.14em] uppercase">{DI.title[L]}</p>
      <p className="mt-1 mb-3 text-xs text-black/55 dark:text-white/55">{DI.lead[L]}</p>
      {!chain && !done && !ex.length ? <p className="text-xs text-black/55 dark:text-white/55">{DI.old[L]}</p> : (
        <div className="space-y-2">
          {done && (
            <p className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-black/[0.03] px-3 py-2 font-mono text-[11px] dark:bg-white/5">
              <span>{done.model}</span>
              <span>{DI.tokens[L]}: {String(done.detail?.tokensIn ?? "?")} / {String(done.detail?.tokensOut ?? "?")}</span>
              <span>{DI.finish[L]}: {String(done.detail?.finish ?? "—")}</span>
              {done.detail?.cost != null && <span>${Number(done.detail.cost).toFixed(4)}</span>}
              <span>{String(done.detail?.final ?? "")} {DI.chars[L]}</span>
            </p>
          )}
          {chain && box(DI.system[L], chain.detail?.system)}
          {chain && box(DI.prompt[L], chain.detail?.prompt)}
          {done && box(DI.raw[L], done.detail?.raw)}
          {done && (done.detail?.thinking ? box(DI.thinking[L], done.detail.thinking) : <p className="px-1 text-[11px] text-black/45 dark:text-white/45">{DI.thinking[L]}: {DI.none[L]}</p>)}
          {ex.map((e) => (
            <div key={e.id} className="space-y-1.5 rounded-xl bg-black/[0.02] p-2 dark:bg-white/[0.03]">
              <p className="px-1 font-mono text-[11px]">{e.step === "ask" ? `${DI.asked[L]}: ${String(e.detail?.question ?? "")}` : DI.explain[L]} · {new Date(e.at).toLocaleString()} · {e.model} · {DI.tokens[L]} {String(e.detail?.tokensIn ?? "?")}/{String(e.detail?.tokensOut ?? "?")}</p>
              {box(DI.part[L], e.detail?.part)}
              {box(DI.answer[L], e.detail?.answer)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const AE = {
  title: { pl: "Błędy modeli (24 h)", en: "Model errors (24 h)", it: "Errori dei modelli (24 h)" },
  lead: { pl: "Każda nieudana próba modelu przy raportach, także gdy potem napisał go inny model: limit, klucz, za długo, odmowa…", en: "Every failed model attempt on reports, also when another model then wrote it: limit, key, too long, refusal…", it: "Ogni tentativo non riuscito di un modello sui report, anche quando poi l'ha scritto un altro modello: limite, chiave, troppo lungo, rifiuto…" },
} as const;
