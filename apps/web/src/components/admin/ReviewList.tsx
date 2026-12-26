"use client";
// Admin, Texts, «The translator's list» (F13): the text beside its original, correct it or say it is fine; the most seen first.
import { useCallback, useEffect, useState } from "react";
import { saveMessage } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import type { Lg, ReviewData, ReviewItem } from "@/lib/review-list";
import { supabaseBrowser } from "@/lib/supabase/client";
import { lostMarks } from "@/lib/text-kind";
import { textMark } from "@/lib/text-mark";
import { l, LANG_NAME, LANGS, pill, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, inputClass, textareaClass } from "./ui";

const T = {
  lang: l("Język do przeczytania", "Language to read", "Lingua da rileggere"), all: l("Wszystkie strony", "Every page", "Tutte le pagine"), every: l("Na każdej stronie", "On every page", "In ogni pagina"), left: l("Zostało {a}, przeczytane {b}", "{a} left, {b} read", "Ne restano {a}, riletti {b}"), wait: l("Szukam tekstów…", "Looking for the texts…", "Cerco i testi…"), seen: l("{n} odsłon w 60 dni", "seen {n} times in 60 days", "visto {n} volte in 60 giorni"), never: l("jeszcze nieoglądany", "not seen yet", "non ancora visto"), ok: l("Przeczytany, jest dobrze", "Read, it is fine", "Riletto, va bene"), save: l("Zapisz poprawkę", "Save the correction", "Salva la correzione"), see: l("Zobacz na stronie", "See it on the site", "Vedilo sul sito"), more: l("Pokaż więcej", "Show more", "Mostra altri"), none: l("Tu wszystko jest już przeczytane.", "Here everything has been read.", "Qui è già tutto riletto."), bad: l("Nie udało się. Spróbuj jeszcze raz.", "It did not work. Try again.", "Non è riuscito. Riprova."), back: l("Cofnij", "Undo", "Annulla"), done: l("Odhaczone: {x}", "Ticked: {x}", "Spuntato: {x}"), lost: l("Brakuje {x}", "{x} is missing", "Manca {x}"), page: l("Strona", "Page", "Pagina"), allok: l("Odhacz wszystkie widoczne ({n})", "Tick all those shown ({n})", "Spunta tutti quelli mostrati ({n})"), sure: l("Na pewno? Przeczytałaś je wszystkie?", "Sure? Have you read them all?", "Sicura? Li hai letti tutti?"),
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));
export function ReviewList() {
  const L = useL(), toast = useToast(), [lang, setLang] = useState<Lg | "">(""), [ns, setNs] = useState(""), [n, setN] = useState(30), [data, setData] = useState<ReviewData | null>(null), [gone, setGone] = useState<string[]>([]), [last, setLast] = useState<ReviewItem | null>(null), [ask, setAsk] = useState(false), at: Lg = lang || (L === "pl" ? "en" : L);
  const load = useCallback(async () => { try { const r = await fetch(`/api/admin/review?l=${at}&ui=${L}&ns=${ns}&n=${n}`, { cache: "no-store" }); if (!r.ok) throw 0; setData(await r.json()); setGone([]); } catch { toast(T.bad[L], "error"); setData((d) => d ?? { items: [], left: 0, done: 0, pages: [] }); } }, [at, L, ns, n, toast]);
  useEffect(() => { void load(); }, [load]);
  const db = () => supabaseBrowser().from("text_reviews" as never);
  const tick = async (xs: ReviewItem[]) => { setGone((g) => [...g, ...xs.map((x) => x.key)]); setLast(xs.length === 1 ? xs[0]! : null); const { error } = await db().upsert(xs.map((x) => ({ key: x.key, lang: at, mark: x.mark, at: new Date().toISOString() })) as never); if (error) { setGone((g) => g.filter((k) => !xs.some((x) => x.key === k))); toast(T.bad[L], "error"); } };
  const fix = async (x: ReviewItem, v: string) => { const r = await saveMessage(x.key, { [at]: v }); if (!r.ok) { toast(T.bad[L], "error"); return; } await tick([{ ...x, mark: textMark(v) }]); setLast(null); };
  const undo = async () => { if (!last) return; const x = last; setLast(null); const { error } = await db().delete().eq("key", x.key).eq("lang", at); if (error) toast(T.bad[L], "error"); else setGone((g) => g.filter((k) => k !== x.key)); };
  const show = data?.items.filter((x) => !gone.includes(x.key)) ?? [], total = data ? data.left - gone.length : 0, pct = data ? Math.round(((data.done + gone.length) / Math.max(1, data.done + data.left)) * 100) : 0;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div role="group" aria-label={T.lang[L]}><p className="mb-2 text-[15px]">{T.lang[L]}</p><div className="flex flex-wrap gap-2">{LANGS.map((g) => <button key={g} type="button" aria-pressed={at === g} onClick={() => { setData(null); setNs(""); setN(30); setLang(g); }} className={pill(at === g)}>{LANG_NAME[g][L]}</button>)}</div></div>
        <label className="block min-w-0 flex-1 basis-64"><span className="mb-2 block text-[15px]">{T.page[L]}</span><select value={ns} onChange={(e) => { setData(null); setN(30); setNs(e.target.value); }} className={cn(inputClass, "h-12")}><option value="">{T.all[L]}</option>{data?.pages.map((p) => <option key={p.id} value={p.id}>{p.name === "*" ? `${T.every[L]}: ${p.id}` : p.name} ({p.n})</option>)}</select></label>
      </div>
      {data && <div><div className="flex justify-between text-[15px]"><span>{fill(T.left[L], { a: total, b: data.done + gone.length })}</span>{!ns && <span className="tabular-nums">{pct}%</span>}</div>{!ns && <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${pct}%` }} /></div>}</div>}
      {last && <p role="status" className="flex flex-wrap items-center gap-x-4 rounded-xl bg-[#B08D57]/10 px-5 py-2 text-[15px]"><span className="min-w-0 flex-1 truncate">{fill(T.done[L], { x: last.text })}</span><button type="button" onClick={undo} className="min-h-11 underline underline-offset-4">{T.back[L]}</button></p>}
      {!data ? <p className="text-[16px] opacity-60">{T.wait[L]}</p> : !show.length ? <p className="text-[16px]">{T.none[L]}</p> : <ul className="space-y-3">{show.map((x) => <Row key={x.key} x={x} lang={at} onOk={() => tick([x])} onFix={(v) => fix(x, v)} />)}</ul>}
      {data && <div className="flex flex-wrap items-center gap-3">{total > show.length && <button type="button" onClick={() => setN(n + 40)} className={cn(btnGhost, "h-12")}>{T.more[L]}</button>}{show.length > 1 && <button type="button" onClick={() => { if (!ask) { setAsk(true); return; } setAsk(false); void tick(show).then(load); }} onBlur={() => setAsk(false)} className="min-h-11 text-[15px] underline underline-offset-4 opacity-75">{ask ? T.sure[L] : fill(T.allok[L], { n: show.length })}</button>}</div>}
    </div>
  );
}
function Row({ x, lang, onOk, onFix }: { x: ReviewItem; lang: Lg; onOk: () => void; onFix: (v: string) => Promise<void> }) {
  const L = useL(), [v, setV] = useState(x.text), [busy, setBusy] = useState(false), lost = lostMarks(x.text, v), changed = v.trim() !== x.text.trim() && !!v.trim();
  return (
    <li className="rounded-2xl border border-black/[0.07] bg-white p-5 md:p-6 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-[14px] text-black/55 dark:text-white/55">{x.where}, {x.seen ? fill(T.seen[L], { n: x.seen }) : T.never[L]}</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-2"><p className="text-[16px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] text-black/70 dark:text-white/70">{x.from}</p><textarea lang={lang} aria-label={x.where} rows={v.length > 80 ? 3 : 1} value={v} onChange={(e) => setV(e.target.value)} className={cn(textareaClass, "min-h-12 text-[16px] [field-sizing:content]")} /></div>
      {lost.length > 0 && <p role="alert" className="mt-2 text-[15px] text-red-700 dark:text-red-300">{fill(T.lost[L], { x: lost.join(", ") })}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">{changed ? <button type="button" disabled={busy || lost.length > 0} onClick={async () => { setBusy(true); await onFix(v.trim()); setBusy(false); }} className={cn(btnPrimary, "!h-12 disabled:opacity-40")}>{T.save[L]}</button> : <button type="button" onClick={onOk} className={cn(btnGhost, "h-12")}>{T.ok[L]}</button>}{x.link && <a href={`/${lang}${x.link}${x.link.includes("?") ? "&" : "?"}correct=1`} target="_blank" className={cn(soft, "min-h-11 content-center underline underline-offset-4")}>{T.see[L]}</a>}</div>
    </li>
  );
}
