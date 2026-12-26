"use client";
/** Two versions of the instruction (E12) and good examples (E13), both off at the start. Settings in site_settings `ai_deep` (trial, examples); figures from the function deep_versions, texts in the table ai_examples. */
import { useCallback, useEffect, useState } from "react";
import { DEEP_ASK, DEEP_SYSTEM, type DeepKind, type DeepSettings } from "@/lib/ai-prompts";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { NumInput } from "@/components/ui/NumInput";
import { DefOpt, HX, ModelList, optimizedModels } from "./GenPolicyEditor";
import { PromptBox } from "./PromptBox";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
type Set = (f: (o: DeepSettings) => DeepSettings) => void;
const w = (pl: string, en: string, it: string) => ({ pl, en, it });
const soft = "text-[15px] leading-relaxed text-black/70 dark:text-white/70";
const T = {
  on: w("Próbuj dwóch wersji", "Try two versions", "Prova due versioni"),
  onH: w("Część czytań pisze wersja B, reszta wersja A (ta z «Promptów» i «Modeli»). Klientka nic nie widzi, może tylko dać gwiazdki. Tu porównujesz średnie.", "Some readings are written by version B, the others by version A (the one of «Prompts» and «Models»). The client sees nothing, she can only give stars. Here you compare the averages.", "Una parte delle letture la scrive la versione B, le altre la versione A (quella di «Prompt» e «Modelli»). La cliente non vede niente, può solo dare le stelle. Qui confronti le medie."),
  share: w("Ile czytań na 100 pisze wersja B", "How many readings in 100 go to version B", "Quante letture su 100 alla versione B"), which: w("Które czytania", "Which readings", "Quali letture"), all: w("Wszystkie", "All of them", "Tutte"),
  b: w("Wersja B", "Version B", "Versione B"), bH: w("Zmień tylko to, co chcesz sprawdzić. Puste pole = tak samo jak w wersji A.", "Change only what you want to try. An empty field = the same as version A.", "Cambia solo quello che vuoi provare. Campo vuoto = uguale alla versione A."),
  sys: w("Kim jest autor", "Who writes", "Chi scrive"), ask: w("Prośba z danymi", "The request with the data", "La richiesta con i dati"), models: w("Modele wersji B", "Models of version B", "Modelli della versione B"), add: w("dodaj model", "add a model", "aggiungi un modello"),
  same: w("Wersja B jest teraz taka sama jak A: wpisz instrukcję albo wybierz modele.", "Version B is the same as A now: write an instruction or choose the models.", "Adesso la versione B è uguale alla A: scrivi un'istruzione o scegli i modelli."),
  res: w("Wyniki", "Results", "Risultati"), days: w("dni", "days", "giorni"), n: w("czytań", "readings", "letture"), rated: w("ocenionych", "with stars", "con le stelle"), none: w("Jeszcze nie ma czytań do porównania.", "No readings to compare yet.", "Ancora nessuna lettura da confrontare."), noDb: w("Wyniki pojawią się po aktualizacji bazy danych.", "The results will show after the update of the database.", "I risultati arrivano dopo l'aggiornamento del database."),
  few: w("Poczekaj na co najmniej 10 ocen na wersję, zanim wybierzesz.", "Wait for at least 10 votes for each version before choosing.", "Aspetta almeno 10 voti per versione prima di scegliere."), win: w("Zachowaj wersję B jako jedyną", "Keep version B for good", "Tieni la versione B per sempre"), won: w("Wersja B jest teraz instrukcją wszystkich czytań. Zapisz.", "Version B is now the instruction of all the readings. Save.", "Ora la versione B è l'istruzione di tutte le letture. Salva."),
  ex: w("Pokazuj modelom dobre przykłady", "Show the models good examples", "Mostra ai modelli gli esempi buoni"), exH: w("Do prośby dołączamy zaznaczone teksty: uczą tonu i rytmu, nie treści. Każdy przykład kosztuje trochę więcej tokenów.", "The chosen texts go with the request: they teach tone and rhythm, not content. Each example takes a few more tokens.", "Alla richiesta si aggiungono i testi scelti: insegnano tono e ritmo, non il contenuto. Ogni esempio consuma qualche token in più."),
  exN: w("Ile przykładów naraz", "How many at a time", "Quanti per volta"), list: w("Przykłady", "Examples", "Esempi"), new: w("Nowy przykład", "New example", "Nuovo esempio"), title: w("Tytuł (dla Ciebie)", "Title (for you)", "Titolo (per te)"), body: w("Tekst", "Text", "Testo"), kind: w("Czytanie", "Reading", "Lettura"), lang: w("Język", "Language", "Lingua"),
  clean: w("Usuń imię, datę urodzenia i wszystko, co mówi o konkretnej osobie: ten tekst trafi do modeli przy innych czytaniach.", "Take out the name, the date of birth and anything that tells of a real person: this text goes to the models with other readings.", "Togli il nome, la data di nascita e tutto quello che racconta di una persona vera: questo testo va ai modelli insieme ad altre letture."),
  save: w("Zapisz", "Save", "Salva"), saved: w("Zapisano", "Saved", "Salvato"), cancel: w("Anuluj", "Cancel", "Annulla"), del: w("Usuń", "Delete", "Elimina"), edit: w("Popraw", "Edit", "Modifica"), sure: w("Usunąć ten przykład?", "Delete this example?", "Eliminare questo esempio?"), used: w("Używany", "In use", "In uso"), empty: w("Brak przykładów. Dodaj tekst albo wybierz «Zachowaj jako przykład» przy udanym czytaniu.", "No examples. Add a text or choose «Keep as an example» on a good reading.", "Nessun esempio. Aggiungi un testo o scegli «Tieni come esempio» su una lettura riuscita."), bad: w("Nie udało się. Spróbuj jeszcze raz.", "It didn't work. Try again.", "Non ha funzionato. Riprova."), len: w("Tekst: od 40 do 12 000 znaków.", "Text: 40 to 12,000 characters.", "Testo: da 40 a 12.000 caratteri."),
} as const;
const Check = ({ on, set, name, help }: { on: boolean; set: (v: boolean) => void; name: string; help: string }) => <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-[#B08D57]" /><span><span className="block text-[17px] font-medium">{name}</span><span className={cn(soft, "mt-1 block max-w-3xl")}>{help}</span></span></label>;

type Res = { kind: DeepKind; variant: string; n: number; rated: number; stars: number | null };
export function TrialTab({ l, s, setS, kinds, names }: { l: L; s: DeepSettings; setS: Set; kinds: DeepKind[]; names: Record<DeepKind, Record<L, string>> }) {
  const t = s.trial, toast = useToast(), put = (p: Partial<DeepSettings["trial"]>) => setS((o) => ({ ...o, trial: { ...o.trial, ...p } })), own = kinds.filter((k) => k !== "talk"), [rows, setRows] = useState<Res[] | null | "bad">(null), [days, setDays] = useState(90);
  useEffect(() => { let off = false; setRows(null); void supabaseBrowser().rpc("deep_versions", { p_days: days }).then(({ data, error }) => { if (!off) setRows(error ? "bad" : (data as Res[]).map((r) => ({ ...r, n: Number(r.n), rated: Number(r.rated), stars: r.stars == null ? null : Number(r.stars) }))); }); return () => { off = true; }; }, [days]);
  const same = !t.system.trim() && !t.ask.trim() && !t.models.length, shown = Array.isArray(rows) ? own.map((k) => ({ k, a: rows.find((r) => r.kind === k && r.variant === "a"), b: rows.find((r) => r.kind === k && r.variant === "b") })).filter((x) => x.b) : [];
  const cell = (r?: Res) => <span className="block"><span className="block text-[20px] tabular-nums">{r?.stars != null ? `${r.stars.toFixed(1)} ★` : "–"}</span><span className={cn(soft, "block text-[14px]")}>{r?.n ?? 0} {T.n[l]} · {r?.rated ?? 0} {T.rated[l]}</span></span>;
  const keep = () => { setS((o) => ({ ...o, system: o.trial.system.trim() || o.system, ask: o.trial.ask.trim() || o.ask, models: o.trial.models.length ? o.trial.models : o.models, trial: { ...o.trial, on: false, system: "", ask: "", models: [] } })); toast(T.won[l], "ok"); };
  return (
    <div className="space-y-5">
      <Card>
        <Check on={t.on} set={(on) => put({ on })} name={T.on[l]} help={T.onH[l]} />
        <div className="mt-6 grid gap-5 sm:grid-cols-[240px_minmax(0,1fr)]">
          <label className="block text-[15px]"><span className="mb-1.5 block">{T.share[l]}</span><NumInput type="number" min="5" max="95" className={inputClass} value={t.share} onChange={(e) => put({ share: Number(e.target.value) || 50 })} /></label>
          <fieldset className="text-[15px]"><legend className="mb-1.5">{T.which[l]}</legend><div className="flex flex-wrap gap-2">{([null, ...own] as (DeepKind | null)[]).map((k) => { const on = k ? t.kinds.includes(k) : !t.kinds.length; return <button key={k ?? "all"} type="button" aria-pressed={on} onClick={() => put({ kinds: !k ? [] : on ? t.kinds.filter((x) => x !== k) : [...t.kinds, k] })} className={cn("min-h-11 rounded-full border px-4 text-left", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{k ? names[k][l] : T.all[l]}</button>; })}</div></fieldset>
        </div>
      </Card>
      <Card title={T.b[l]}>
        <p className={cn(soft, "max-w-3xl")}>{T.bH[l]}</p>{t.on && same && <p role="status" className="mt-3 max-w-3xl rounded-xl bg-amber-500/10 px-4 py-3 text-[15px]">{T.same[l]}</p>}
        <div className="mt-6 space-y-8">
          <PromptBox L={l} rows={9} label={T.sys[l]} value={t.system} def={s.system.trim() || DEEP_SYSTEM} onChange={(system) => put({ system })} />
          <PromptBox L={l} rows={5} label={T.ask[l]} value={t.ask} def={s.ask.trim() || DEEP_ASK} onChange={(ask) => put({ ask })} need={["brief", "member", "data"]} />
          <ModelList label={T.models[l]} list={t.models} set={(models) => put({ models })} t={{ add: T.add[l] }} x={HX[l]} actions={<DefOpt x={HX[l]} onDef={() => put({ models: [] })} onOpt={async () => { const m = await optimizedModels(3); if (m.length) put({ models: m }); }} />} />
        </div>
      </Card>
      <Card title={T.res[l]}>
        <div className="mb-4 flex flex-wrap gap-2">{[30, 90, 365].map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={cn("min-h-11 rounded-full border px-4 text-[15px]", days === d ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{d} {T.days[l]}</button>)}</div>
        {rows === null ? <p className={soft}>…</p> : rows === "bad" ? <p className={soft}>{T.noDb[l]}</p> : !shown.length ? <p className={soft}>{T.none[l]}</p> : <>
          <ul className="divide-y divide-black/8 dark:divide-white/10">{shown.map((x) => <li key={x.k} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_170px_170px]"><span className="text-[16px]">{names[x.k][l]}</span><span className="flex gap-3"><b className="font-medium">A</b>{cell(x.a)}</span><span className="flex gap-3"><b className="font-medium text-[#8A6A33] dark:text-[#e6c98c]">B</b>{cell(x.b)}</span></li>)}</ul>
          <p className={cn(soft, "mt-3")}>{T.few[l]}</p>
        </>}
        {!same && <button type="button" onClick={keep} className={cn(btnGhost, "mt-5 min-h-11")}>{T.win[l]}</button>}
      </Card>
    </div>
  );
}

export type Draft = { id?: string; kind: DeepKind; lang: L; title: string; body: string };
type Ex = Draft & { id: string; on_air: boolean };
export function ExamplesTab({ l, s, setS, kinds, names, draft, onDraft }: { l: L; s: DeepSettings; setS: Set; kinds: DeepKind[]; names: Record<DeepKind, Record<L, string>>; draft: Draft | null; onDraft: (d: Draft | null) => void }) {
  const x = s.examples, toast = useToast(), put = (p: Partial<DeepSettings["examples"]>) => setS((o) => ({ ...o, examples: { ...o.examples, ...p } })), [list, setList] = useState<Ex[] | null | "bad">(null), [busy, setBusy] = useState(false), own = kinds.filter((k) => k !== "talk"), db = supabaseBrowser;
  const load = useCallback(async () => { const { data, error } = await supabaseBrowser().from("ai_examples").select("id, kind, lang, title, body, on_air").order("created_at", { ascending: false }).limit(200); setList(error ? "bad" : (data as Ex[])); }, []);
  useEffect(() => { void load(); }, [load]);
  const fits = !!draft && draft.body.trim().length >= 40 && draft.body.length <= 12000;
  const run = async (f: PromiseLike<{ error: unknown }>) => { setBusy(true); const { error } = await f; setBusy(false); toast(error ? T.bad[l] : T.saved[l], error ? "error" : "ok"); if (!error) void load(); return !error; };
  const save = async () => { if (!draft || !fits) return; const { id, ...v } = draft, row = { ...v, title: v.title.trim().slice(0, 120) || null, body: v.body.trim() }; if (await run(id ? db().from("ai_examples").update(row).eq("id", id) : db().from("ai_examples").insert(row))) onDraft(null); };
  return (
    <div className="space-y-5">
      <Card>
        <Check on={x.on} set={(on) => put({ on })} name={T.ex[l]} help={T.exH[l]} />
        <label className="mt-5 block max-w-[240px] text-[15px]"><span className="mb-1.5 block">{T.exN[l]}</span><NumInput type="number" min="1" max="3" className={inputClass} value={x.n} onChange={(e) => put({ n: Number(e.target.value) || 1 })} /></label>
      </Card>
      {list === "bad" ? <Card><p className={soft}>{T.noDb[l]}</p></Card> : draft ? (
        <Card title={draft.id ? T.edit[l] : T.new[l]}>
          <p className="mb-5 max-w-3xl rounded-xl bg-amber-500/10 px-4 py-3 text-[15px] leading-relaxed">{T.clean[l]}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-[15px]"><span className="mb-1.5 block">{T.kind[l]}</span><select value={draft.kind} onChange={(e) => onDraft({ ...draft, kind: e.target.value as DeepKind })} className={inputClass}>{own.map((k) => <option key={k} value={k}>{names[k][l]}</option>)}</select></label>
            <label className="block text-[15px]"><span className="mb-1.5 block">{T.lang[l]}</span><select value={draft.lang} onChange={(e) => onDraft({ ...draft, lang: e.target.value as L })} className={inputClass}><option value="pl">Polski</option><option value="en">English</option><option value="it">Italiano</option></select></label>
            <label className="block text-[15px]"><span className="mb-1.5 block">{T.title[l]}</span><input value={draft.title} maxLength={120} onChange={(e) => onDraft({ ...draft, title: e.target.value })} className={inputClass} /></label>
          </div>
          <label className="mt-4 block text-[15px]"><span className="mb-1.5 block">{T.body[l]}</span><textarea lang={draft.lang} rows={14} value={draft.body} onChange={(e) => onDraft({ ...draft, body: e.target.value })} className={textareaClass} /></label><p className={cn(soft, "mt-1.5 text-[14px]", draft.body && !fits && "text-red-700 dark:text-red-300")}>{T.len[l]} {draft.body.length.toLocaleString(l)}</p>
          <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={busy || !fits} onClick={() => void save()} className={cn(btnPrimary, "min-h-11")}>{T.save[l]}</button><button type="button" onClick={() => onDraft(null)} className={cn(btnGhost, "min-h-11")}>{T.cancel[l]}</button></div>
        </Card>
      ) : (
        <Card title={T.list[l]}>
          {!list ? <p className={soft}>…</p> : !list.length ? <p className={soft}>{T.empty[l]}</p> : <ul className="divide-y divide-black/8 dark:divide-white/10">{list.map((e) => (
            <li key={e.id} className="py-4">
              <p className="text-[16px] font-medium">{e.title || names[e.kind]?.[l] || e.kind}</p><p className={cn(soft, "text-[14px]")}>{names[e.kind]?.[l] ?? e.kind} · {e.lang.toUpperCase()}</p><p className={cn(soft, "mt-1.5 line-clamp-3 max-w-3xl")}>{e.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2"><label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]"><input type="checkbox" checked={e.on_air} disabled={busy} onChange={(v) => void run(db().from("ai_examples").update({ on_air: v.target.checked }).eq("id", e.id))} className="h-5 w-5 accent-[#B08D57]" />{T.used[l]}</label><button type="button" onClick={() => onDraft({ id: e.id, kind: e.kind, lang: e.lang, title: e.title ?? "", body: e.body })} className="min-h-11 text-[15px] underline underline-offset-4">{T.edit[l]}</button><button type="button" disabled={busy} onClick={() => { if (confirm(T.sure[l])) void run(db().from("ai_examples").delete().eq("id", e.id)); }} className={btnDanger}>{T.del[l]}</button></div>
            </li>
          ))}</ul>}
          <button type="button" onClick={() => onDraft({ kind: own[0]!, lang: l, title: "", body: "" })} className={cn(btnPrimary, "mt-5 min-h-11")}>{T.new[l]}</button>
        </Card>
      )}
    </div>
  );
}
