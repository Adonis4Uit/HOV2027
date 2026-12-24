"use client";
// Dashboard › a piece › its texts in the other two languages (N39, 24/12): written by hand or by the machine, then read by the staff.
import { useLocale } from "next-intl";
import { useState } from "react";
import type { ProductInput } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { aiErrText } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { knownWord, mainLang, PIECE_FIELDS, PIECE_LANGS, pieceTodo, type PieceI18n, type PieceLang, type PieceTexts } from "@/lib/piece-i18n";
import { translatePiece } from "@/lib/piece-translate";
import { btnGhost, Card, inputClass, textareaClass } from "./ui";
import { useToast } from "./Toaster";

type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const X = {
  title: l("Teksty w trzech językach", "Texts in three languages", "Testi in tre lingue"),
  lead: l("Klient czyta stronę po polsku, angielsku albo włosku. Teksty z pól powyżej są w jednym języku: tutaj są pozostałe dwa.", "Visitors read the site in Polish, English or Italian. The texts in the fields above are in one language: here are the other two.", "Chi visita legge il sito in polacco, inglese o italiano. I testi dei campi qui sopra sono in una lingua: qui ci sono le altre due."),
  main: l("Pola powyżej są napisane po", "The fields above are written in", "I campi qui sopra sono scritti in"),
  mainHint: l("Jeśli wybierzesz język, który ma już swoje teksty, oba zamienią się miejscami.", "If you choose a language that already has its texts, the two change places.", "Se scegli una lingua che ha già i suoi testi, le due si scambiano di posto."),
  go: l("Przetłumacz brakujące", "Translate what is missing", "Traduci quello che manca"), again: l("Przetłumacz wszystko od nowa", "Translate everything again", "Ritraduci tutto da capo"), busy: l("Tłumaczę…", "Translating…", "Traduco…"),
  sure: l("Zastąpić także teksty, które już są?", "Replace the texts that are already there too?", "Sostituire anche i testi che ci sono già?"),
  done: l("Przetłumaczone. Przeczytaj, popraw i zapisz.", "Translated. Read, correct and save.", "Tradotto. Leggi, correggi e salva."), nothing: l("Wszystko jest już przetłumaczone.", "Everything is already translated.", "È già tutto tradotto."), bad: l("Tłumaczenie przyszło w złej formie. Spróbuj jeszcze raz.", "The translation came back in the wrong form. Try again.", "La traduzione è arrivata in una forma sbagliata. Riprova."),
  check: l("Tłumaczenie maszynowe: przeczytaj je.", "Machine translation: read it.", "Traduzione automatica: da rileggere."), ok: l("Przeczytane, w porządku", "Read, it is fine", "Riletta, va bene"),
  changed: l("Główny tekst zmienił się: sprawdź tłumaczenie.", "The main text has changed: check the translation.", "Il testo principale è cambiato: controlla la traduzione."),
  empty: l("Najpierw napisz tekst w polach powyżej.", "Write the text in the fields above first.", "Prima scrivi il testo nei campi qui sopra."), auto: l("ze słownika", "from the dictionary", "dal dizionario"),
  left: l("brakuje", "missing", "mancano"), step: l("Etap", "Step", "Tappa"),
};
const F: Record<string, L3> = {
  title: l("Tytuł", "Title", "Titolo"), note: l("Opis", "Description", "Descrizione"), fabric: l("Tkanina", "Fabric", "Tessuto"), color: l("Kolor", "Colour", "Colore"), condition: l("Stan", "Condition", "Condizioni"), measurements: l("Wymiary", "Measures", "Misure"),
  origin: l("Pochodzenie", "Origin", "Provenienza"), sale_label: l("Nazwa promocji", "Sale name", "Nome dello sconto"), intro: l("Historia: pochodzenie", "Story: provenance", "Storia: provenienza"), restorations: l("Historia: renowacje", "Story: restorations", "Storia: restauri"),
};
const NAMES: Record<PieceLang, L3> = { pl: l("polsku", "Polish", "polacco"), en: l("angielsku", "English", "inglese"), it: l("włosku", "Italian", "italiano") };
const TAB: Record<PieceLang, string> = { pl: "Polski", en: "English", it: "Italiano" };

export function PieceTextsCard({ p, initial, onChange, ai }: { p: ProductInput; initial: ProductInput; onChange: (x: Partial<ProductInput>) => void; /** The role may use the AI. */ ai: boolean }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast();
  const from = mainLang(p.i18n), others = PIECE_LANGS.filter((x) => x !== from), [tab, setTab] = useState<PieceLang>(others[0]!), [busy, setBusy] = useState(false);
  const cur = tab === from ? others[0]! : tab, x: PieceI18n = p.i18n ?? { lang: from }, mine: PieceTexts = x[cur] ?? {};
  const put = (patch: PieceTexts) => onChange({ i18n: { ...x, lang: from, label: p.sale_label ?? undefined, [cur]: { ...mine, ...patch } } });
  const checked = (lang: PieceLang) => onChange({ i18n: { ...x, check: (x.check ?? []).filter((y) => y !== lang) } });

  /** Another main language: its texts, when there are some, move to the fields above and the old ones take their place here. */
  const setMain = (to: PieceLang) => {
    const its = x[to];
    if (!its?.title) return onChange({ i18n: { ...x, lang: to } });
    const back: PieceTexts = {}, up: Record<string, unknown> = {};
    for (const f of PIECE_FIELDS) { const base = (p[f] as string | null | undefined) ?? ""; if (base) back[f] = base; if (base || its[f]) up[f] = its[f] || knownWord(f, base, to) || base; }
    if (p.story) {
      back.intro = p.story.intro; back.restorations = p.story.restorations; back.timeline = p.story.timeline?.map((s) => s.text);
      up.story = { ...p.story, intro: its.intro || p.story.intro, restorations: its.restorations || p.story.restorations, timeline: p.story.timeline?.map((s, i) => ({ ...s, text: its.timeline?.[i] || s.text })) };
    }
    const next: PieceI18n = { ...x, lang: to, [from]: back, label: (up.sale_label as string | undefined) ?? undefined, check: (x.check ?? []).filter((y) => y !== to) };
    delete next[to];
    onChange({ ...(up as Partial<ProductInput>), i18n: next });
  };
  const translate = async (all: boolean) => {
    if (all && !confirm(t("sure"))) return;
    setBusy(true);
    const r = await translatePiece(p, { all }).catch(() => ({ ok: false as const, error: aiErrText("net") }));
    setBusy(false);
    if (!r.ok) return toast(r.error === "json" ? t("bad") : r.error, "error");
    if (!r.wrote) return toast(t("nothing"));
    onChange({ i18n: r.i18n }); toast(t("done"));
  };
  const rows: { k: string; base: string; value: string; known: string | null; long?: boolean; set: (v: string) => void; stale: boolean }[] = [];
  for (const f of PIECE_FIELDS) {
    const base = ((p[f] as string | null | undefined) ?? "").trim();
    if (!base || !/\p{L}{2}/u.test(base)) continue;
    const old = initial.i18n?.[cur]?.[f], value = mine[f] ?? "";
    rows.push({ k: F[f]![L], base, value, known: knownWord(f, base, cur), long: f === "note", set: (v) => put({ [f]: v }), stale: !!value && value === old && base !== (((initial[f] as string | null | undefined) ?? "").trim()) });
  }
  for (const f of ["intro", "restorations"] as const) { const base = p.story?.[f]?.trim(); if (base) rows.push({ k: F[f]![L], base, value: mine[f] ?? "", known: null, long: true, set: (v) => put({ [f]: v }), stale: !!mine[f] && mine[f] === initial.i18n?.[cur]?.[f] && base !== (initial.story?.[f]?.trim() ?? "") }); }
  p.story?.timeline?.forEach((s, i) => { if (s.text.trim()) rows.push({ k: `${t("step")} ${s.year || i + 1}`, base: s.text, value: mine.timeline?.[i] ?? "", known: null, set: (v) => put({ timeline: (p.story?.timeline ?? []).map((_, j) => (j === i ? v : (mine.timeline?.[j] ?? ""))) }), stale: !!mine.timeline?.[i] && mine.timeline[i] === initial.i18n?.[cur]?.timeline?.[i] && s.text !== initial.story?.timeline?.[i]?.text }); });

  return (
    <Card title={t("title")}>
      <p className="text-sm text-black/60 dark:text-white/60">{t("lead")}</p>
      <label className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">{t("main")}
        <select value={from} onChange={(e) => setMain(e.target.value as PieceLang)} className={cn(inputClass, "w-auto min-w-36")}>{PIECE_LANGS.map((k) => <option key={k} value={k}>{NAMES[k][L]}</option>)}</select>
      </label>
      <p className="mt-1.5 text-xs text-black/50 dark:text-white/50">{t("mainHint")}</p>
      {!p.title.trim() ? <p className="mt-4 text-sm">{t("empty")}</p> : <>
        <div role="tablist" className="mt-5 flex flex-wrap gap-2">
          {others.map((k) => { const s = pieceTodo(p, k), miss = s.need - s.have, warn = (x.check ?? []).includes(k); return (
            <button key={k} type="button" role="tab" aria-selected={cur === k} onClick={() => setTab(k)} className={cn("flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition", cur === k ? "border-[#B08D57] bg-[#B08D57]/12 font-medium" : "border-black/10 dark:border-white/15")}>
              <span aria-hidden className={cn("h-2 w-2 rounded-full", miss ? "bg-red-500" : warn ? "bg-amber-500" : "bg-emerald-500")} />{TAB[k]}{miss > 0 && <span className="text-xs opacity-65">{t("left")} {miss}</span>}
            </button>); })}
        </div>
        {ai && <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void translate(false)} className={btnGhost}>{busy ? t("busy") : t("go")}</button>
          <button type="button" disabled={busy} onClick={() => void translate(true)} className="min-h-10 px-1 text-sm underline sm:px-2 underline-offset-4 disabled:opacity-50">{t("again")}</button>
        </div>}
        {(x.check ?? []).includes(cur) && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-amber-500/10 px-4 py-3 text-sm"><span className="min-w-48 flex-1">{t("check")}</span><button type="button" onClick={() => checked(cur)} className={btnGhost}>{t("ok")}</button></div>}
        <div role="tabpanel" lang={cur} className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {rows.map((r) => (
            <label key={r.k} className={cn("block min-w-0", r.long && "sm:col-span-2")}>
              <span className="mb-1.5 flex items-baseline justify-between gap-3 text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55"><span>{r.k}</span>{!r.value && r.known && <span className="tracking-normal normal-case">{t("auto")}</span>}</span>
              {r.long ? <textarea rows={4} value={r.value} onChange={(e) => r.set(e.target.value)} className={textareaClass} /> : <input value={r.value} placeholder={r.known ?? ""} onChange={(e) => r.set(e.target.value)} className={inputClass} />}
              <span lang={from} className={cn("mt-1 block text-xs text-black/50 dark:text-white/50", !r.long && "truncate")}>{r.base}</span>
              {r.stale && <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">{t("changed")}</span>}
            </label>
          ))}
        </div>
      </>}
    </Card>
  );
}
