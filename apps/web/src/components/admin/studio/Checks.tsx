"use client";
// E3, E4, E27: what is missing in the brain, which sentences come back twice in a reading, and the words the owner does not want.
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { BrainRules } from "@/lib/brain-rules";
import type { LibGroup, LibHit } from "@/lib/library";
import type { Lang } from "@/lib/tarot";
import type { Gap, Repeat } from "@/lib/workshop";
import { LibrarySheet } from "../LibraryTools";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card, textareaClass } from "../ui";
import { l, LANG_NAME, LANGS, pill, soft, studio, useL } from "./kit";

type Bad = { id: string; k: string; sheet: string; label: string; group: LibGroup; lang: Lang; word: string; text: string };
const T = {
  lead: l("Program czyta wszystkie teksty biblioteki i pokazuje te, którym warto się przyjrzeć.", "The program reads every text of the library and shows the ones worth a look.", "Il programma legge tutti i testi della biblioteca e mostra quelli da guardare."), go: l("Sprawdź teksty", "Check the texts", "Controlla i testi"), busy: l("Sprawdzam…", "Checking…", "Controllo…"),
  read: l("Przeczytane teksty", "Texts read", "Testi letti"), empty: l("Brakuje tekstu", "Text missing", "Testo mancante"), lang: l("Nieprzetłumaczone", "Not translated", "Non tradotto"), same: l("Te same słowa w dwóch miejscach", "The same words in two places", "Le stesse parole in due posti"), short: l("Krótsze niż podobne", "Shorter than its sisters", "Più corto degli altri uguali"), clean: l("Tu wszystko jest w porządku.", "Everything is fine here.", "Qui è tutto a posto."), also: l("Także w:", "Also in:", "Anche in:"), open: l("Popraw", "Correct", "Correggi"), close: l("Zamknij", "Close", "Chiudi"), more: l("Pokaż więcej", "Show more", "Mostra altri"),
  rep: l("Zdania, które się powtarzają", "Sentences that repeat themselves", "Frasi che si ripetono"), repLead: l("Program układa setki losowych czytań i szuka zdań, które ta sama klientka przeczytałaby dwa razy.", "The program lays out hundreds of readings at random and looks for sentences the same customer would read twice.", "Il programma prepara centinaia di letture a caso e cerca le frasi che la stessa cliente leggerebbe due volte."), repGo: l("Ułóż i porównaj", "Lay out and compare", "Prepara e confronta"), repBusy: l("Układam czytania, chwila…", "Laying out the readings, a moment…", "Preparo le letture, un momento…"), none: l("Żadne zdanie się nie powtarza.", "No sentence repeats itself.", "Nessuna frase si ripete."), of: l("czytań z powtórką", "readings with a repeat", "letture con una ripetizione"), times: l("razy", "times", "volte"),
  classic: l("Tarot", "Tarot", "Tarocchi"), couture: l("Couture", "Couture", "Couture"), numbers: l("Liczby", "Numbers", "Numeri"), matrix: l("Matryca", "Matrix", "Matrice"),
  ban: l("Słowa, których nie chcesz", "Words you do not want", "Parole che non vuoi"), banLead: l("Jedno słowo w wierszu. Gwiazdka na końcu bierze wszystkie końcówki: «magi*». Program szuka ich w bibliotece, a AI ma ich nie używać.", "One word per line. A star at the end takes every ending: «magi*». The program looks for them in the library, and the AI is told not to use them.", "Una parola per riga. Un asterisco alla fine prende tutte le desinenze: «magi*». Il programma le cerca nella biblioteca e l'IA riceve l'ordine di non usarle."), on: l("Kontrola włączona", "Check on", "Controllo acceso"), ai: l("Także w tekstach AI", "Also in the AI texts", "Anche nei testi dell'IA"), save: l("Zapisz listę", "Save the list", "Salva l'elenco"), saved: l("Zapisane", "Saved", "Salvato"), banNone: l("Żadnego z tych słów nie ma w bibliotece.", "None of these words is in the library.", "Nessuna di queste parole è nella biblioteca."), found: l("Znalezione w bibliotece", "Found in the library", "Trovate nella biblioteca"),
} as const;

function Row({ r, groups, mark, children }: { r: { id: string; k: string; sheet: string; label: string; group: LibGroup; lang: Lang; text: string }; groups: Record<LibGroup, string>; mark?: string; children?: React.ReactNode }) {
  const L = useL(), [hit, setHit] = useState<LibHit | null>(null), [n, setN] = useState(0), get = async () => { const x = await studio<{ hit: LibHit }>({ op: "sheet", id: r.id, k: r.k, ui: L }); if (x.ok) { setHit(x.hit); setN((v) => v + 1); } };
  const i = mark ? r.text.indexOf(mark) : -1;
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2"><div className="min-w-0 flex-1 basis-64"><p className="text-[15px] leading-snug text-black/60 dark:text-white/60">{groups[r.group]} · {r.sheet} · {r.label} · {LANG_NAME[r.lang][L]}</p>{r.text && <p lang={r.lang} className="mt-1 text-[16px] leading-relaxed">{i >= 0 ? <>{r.text.slice(0, i)}<mark className="rounded bg-[#C6A15B]/35 px-0.5 text-inherit">{mark}</mark>{r.text.slice(i + mark!.length)}</> : r.text}</p>}{children}</div>
        <button type="button" aria-expanded={!!hit} onClick={() => (hit ? setHit(null) : void get())} className={btnGhost}>{T[hit ? "close" : "open"][L]}</button></div>
      {hit && <div className="mt-4"><LibrarySheet key={n} hit={hit} q="" group={groups[r.group]} onSaved={() => void get()} /></div>}
    </li>
  );
}
function List<R extends { id: string; k: string; lang: Lang }>({ rows, draw }: { rows: R[]; draw: (r: R) => React.ReactNode }) {
  const L = useL(), [n, setN] = useState(12);
  return <><ul className="divide-y divide-black/[0.07] dark:divide-white/10">{rows.slice(0, n).map(draw)}</ul>{rows.length > n && <button type="button" onClick={() => setN((x) => x + 24)} className={cn(btnGhost, "mt-3")}>{T.more[L]} ({rows.length - n})</button>}</>;
}

export function Checks({ groups, rules }: { groups: Record<LibGroup, string>; rules: BrainRules }) {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], toast = useToast(), [busy, setBusy] = useState(false), [out, setOut] = useState<{ texts: number; gaps: Gap[]; banned: Bad[] } | null>(null), [kind, setKind] = useState<Gap["kind"]>("empty");
  const [rep, setRep] = useState<Repeat[] | null>(null), [repBusy, setRepBusy] = useState(false), [lang, setLang] = useState<Lang>(L), [r, setR] = useState(rules), [words, setWords] = useState<Record<Lang, string>>({ pl: rules.words.pl.join("\n"), en: rules.words.en.join("\n"), it: rules.words.it.join("\n") });
  const check = async () => { setBusy(true); const x = await studio<{ texts: number; gaps: Gap[]; banned: Bad[] }>({ op: "check", ui: L }); setBusy(false); if (!x.ok) return toast(`✗ ${x.error}`, "error"); setOut(x); setKind((["empty", "lang", "same", "short"] as const).find((k) => x.gaps.some((g) => g.kind === k)) ?? "empty"); };
  const lay = async () => { setRepBusy(true); const x = await studio<{ list: Repeat[] }>({ op: "repeats", lang, ui: L, names: { number: t("numbers"), matrix: t("matrix") } }); setRepBusy(false); if (x.ok) setRep(x.list); else toast(`✗ ${x.error}`, "error"); };
  const save = async () => { setBusy(true); const x = await studio<{ value: BrainRules }>({ op: "rules", value: { ...r, words: Object.fromEntries(LANGS.map((g) => [g, words[g].split("\n")])) } }); setBusy(false); if (!x.ok) return toast(`✗ ${x.error}`, "error"); setR(x.value); toast(t("saved"), "ok"); void check(); };
  const n = (k: Gap["kind"]) => out?.gaps.filter((g) => g.kind === k).length ?? 0, hits = rep?.filter((x) => x.hit) ?? [];
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center gap-4"><p className={cn(soft, "min-w-0 flex-1 basis-72")}>{t("lead")}</p><button type="button" disabled={busy} onClick={() => void check()} className={btnPrimary}>{t(busy ? "busy" : "go")}</button></div>
        {out && <div className="mt-6"><p role="status" className="text-[15px] text-black/60 dark:text-white/60">{t("read")}: {out.texts.toLocaleString(L)}</p>
          <div className="mt-3 flex flex-wrap gap-2">{(["empty", "lang", "same", "short"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>{t(k)} <span className="tabular-nums opacity-70">{n(k)}</span></button>)}</div>
          <div className="mt-3">{n(kind) ? <List key={kind} rows={out.gaps.filter((g) => g.kind === kind)} draw={(g) => <Row key={`${g.id}|${g.k}|${g.lang}`} r={g} groups={groups}>{g.also && <p className="mt-1 text-[15px] text-black/60 dark:text-white/60">{t("also")} {g.also}</p>}</Row>} /> : <p className="py-4 text-[16px]">{t("clean")}</p>}</div>
        </div>}
      </Card>
      <Card>
        <h2 className="font-display text-[1.7rem] leading-tight">{t("rep")}</h2><p className={cn(soft, "mt-2 max-w-3xl")}>{t("repLead")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">{LANGS.map((g) => <button key={g} type="button" aria-pressed={lang === g} onClick={() => setLang(g)} className={pill(lang === g)}>{LANG_NAME[g][L]}</button>)}<button type="button" disabled={repBusy} onClick={() => void lay()} className={cn(btnPrimary, "w-full sm:ml-auto sm:w-auto")}>{t(repBusy ? "repBusy" : "repGo")}</button></div>
        {rep && <div role="status" className="mt-5">{!hits.length ? <p className="text-[16px]">{t("none")}</p> : <ul className="divide-y divide-black/[0.07] dark:divide-white/10">{hits.map((x) => { const [room, name] = x.source.split("|"), pc = Math.round((x.hit / x.tries) * 100); return (
          <li key={x.source} className="py-4"><div className="flex flex-wrap items-baseline gap-x-3"><p className="text-[17px] font-medium">{name}</p><p className="text-[15px] text-black/60 dark:text-white/60">{t(room as "classic")}</p><p className="ml-auto text-[15px] tabular-nums">{pc}% {t("of")}</p></div>
            <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${Math.max(2, pc)}%` }} /></span>
            <ul className="mt-3 space-y-2">{x.top.slice(0, 3).map((s) => <li key={s.text} lang={lang} className="text-[16px] leading-relaxed">«{s.text}» <span className="text-[15px] whitespace-nowrap text-black/60 dark:text-white/60">{s.times} {t("times")}</span></li>)}</ul></li>
        ); })}</ul>}</div>}
      </Card>
      <Card>
        <h2 className="font-display text-[1.7rem] leading-tight">{t("ban")}</h2><p className={cn(soft, "mt-2 max-w-3xl")}>{t("banLead")}</p>
        <div className="mt-4 flex flex-wrap gap-2">{(["on", "ai"] as const).map((k) => <button key={k} type="button" role="switch" aria-checked={r[k]} onClick={() => setR((x) => ({ ...x, [k]: !x[k] }))} className={pill(r[k])}>{t(k)}</button>)}</div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">{LANGS.map((g) => <label key={g} className="block min-w-0"><span className="mb-1.5 block text-[15px] font-medium">{LANG_NAME[g][L]}</span><textarea data-no-ai lang={g} rows={6} spellCheck={false} value={words[g]} onChange={(e) => setWords((w) => ({ ...w, [g]: e.target.value }))} className={cn(textareaClass, "w-full text-[16px] leading-relaxed")} /></label>)}</div>
        <button type="button" disabled={busy} onClick={() => void save()} className={cn(btnPrimary, "mt-5")}>{t("save")}</button>
        {out && r.on && LANGS.some((g) => r.words[g].length) && <div className="mt-6">{out.banned.length ? <><p className="text-[16px] font-medium">{t("found")}: {out.banned.length}</p><List rows={out.banned} draw={(b) => <Row key={`${b.id}|${b.k}|${b.lang}|${b.word}`} r={b} groups={groups} mark={b.word} />} /></> : <p className="text-[16px]">{t("banNone")}</p>}</div>}
      </Card>
    </div>
  );
}
