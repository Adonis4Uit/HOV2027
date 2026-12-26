"use client";
// Admin › Today › Changes: who changed what and when, what it was before, and a button to put it back.
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import type { Diff } from "@/lib/admin-changes";
import { backTo, type BackReply, keepChanges, undoChange, type UndoResult } from "@/lib/actions/admin-log";
import { cn } from "@/lib/cn";
import { groups, sentence, sentenceN } from "@/lib/change-words";
import { finder } from "@/lib/find";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

export type LogLine = { id: number; at: string; uid: string; tbl: string; when: string; who: string; area: string; what: string; op: "insert" | "update" | "delete"; undone: boolean; list: Diff[]; more: number };
export type LogText = { empty: string; search: string; before: string; after: string; none: string; more: string; undo: string; undoing: string; undone: string; sure: string; yes: string; no: string; again: string; op: Record<LogLine["op"], string>; res: Record<UndoResult, string>; show: string; hide: string };

type Loc = "pl" | "en" | "it";
const X = {
  pl: { all: "Wszyscy", areas: "Wszystkie miejsca", any: "Kiedykolwiek", day: "Ostatnia doba", week: "Ostatnie 7 dni", who: "Kto", area: "Gdzie", when: "Kiedy", pick: "Zaznacz: {x}", undoN: "Cofnij zaznaczone ({n})", none: "Odznacz", did: "Cofnięte: {a} z {b}.", older: "Pokaż starsze", cap: "Widać ostatnie {n} zmian.",
    title: "Wróć do tego, co było", lead: "Wybierz chwilę: wszystko, co zmieniono później, wraca do stanu z tamtej chwili. Możesz wybrać tylko jedno miejsce albo jedną osobę.", hour: "Godzinę temu", morn: "Dziś rano", yest: "Wczoraj o tej porze", wk: "Tydzień temu", at: "Dzień i godzina", look: "Sprawdź, ile to zmian", zero: "Od tamtej chwili nic się nie zmieniło.", sure: "Zmian do cofnięcia: {n}. Najnowsza pierwsza. Nowo dodane rzeczy zostają.", yes: "Tak, wróć do tamtej chwili", no: "Zostaw, jak jest", ok: "Cofnięte: {a} z {b}.", skip: "Pominięte: {x}.", here: "Wróć do chwili przed tą zmianą",
    err: { forbidden: "Tylko administratorzy mogą to zrobić.", many: "To ponad 500 zmian: wybierz bliższą chwilę albo jedno miejsce.", far: "Można wrócić najwyżej o 60 dni.", missing: "Potrzebna jest najpierw aktualizacja bazy danych.", error: "Nie udało się. Spróbuj ponownie." }, why: { changed: "zmienione jeszcze raz później", gone: "już nie istnieją", state: "stan zamówień i płatności", done: "już cofnięte", insert: "nowo dodane", forbidden: "bez uprawnień", error: "błąd" } as Record<string, string>,
    keep: "Jak długo trzymać historię", days: "{n} dni", saved: "Zapisano" },
  en: { all: "Everybody", areas: "Every place", any: "Any time", day: "Last 24 hours", week: "Last 7 days", who: "Who", area: "Where", when: "When", pick: "Select: {x}", undoN: "Undo the selected ({n})", none: "Clear", did: "Undone: {a} of {b}.", older: "Show older ones", cap: "You see the last {n} changes.",
    title: "Back to how it was", lead: "Choose a moment: everything changed after it goes back to how it was then. You can choose only one place or one person.", hour: "An hour ago", morn: "This morning", yest: "Yesterday at this time", wk: "A week ago", at: "Day and hour", look: "See how many changes", zero: "Nothing has changed since then.", sure: "Changes to undo: {n}. The newest first. What was newly added stays.", yes: "Yes, back to that moment", no: "Leave it as it is", ok: "Undone: {a} of {b}.", skip: "Left out: {x}.", here: "Back to just before this change",
    err: { forbidden: "Only administrators can do this.", many: "That is more than 500 changes: choose a closer moment or one place.", far: "You can go back 60 days at most.", missing: "The database has to be updated first.", error: "It did not work. Try again." }, why: { changed: "changed again later", gone: "no longer there", state: "state of orders and payments", done: "already undone", insert: "newly added", forbidden: "not allowed", error: "error" } as Record<string, string>,
    keep: "How long to keep the history", days: "{n} days", saved: "Saved" },
  it: { all: "Tutti", areas: "Tutti i posti", any: "Sempre", day: "Ultime 24 ore", week: "Ultimi 7 giorni", who: "Chi", area: "Dove", when: "Quando", pick: "Seleziona: {x}", undoN: "Annulla le selezionate ({n})", none: "Deseleziona", did: "Annullate: {a} su {b}.", older: "Mostra le più vecchie", cap: "Vedi le ultime {n} modifiche.",
    title: "Torna a com'era", lead: "Scegli un momento: tutto quello che è cambiato dopo torna com'era allora. Puoi scegliere anche un solo posto o una sola persona.", hour: "Un'ora fa", morn: "Stamattina", yest: "Ieri a quest'ora", wk: "Una settimana fa", at: "Giorno e ora", look: "Guarda quante modifiche sono", zero: "Da quel momento non è cambiato niente.", sure: "Modifiche da annullare: {n}. Dalla più recente. Le cose aggiunte da zero restano.", yes: "Sì, torna a quel momento", no: "Lascia così", ok: "Annullate: {a} su {b}.", skip: "Saltate: {x}.", here: "Torna a prima di questa modifica",
    err: { forbidden: "Possono farlo solo gli amministratori.", many: "Sono più di 500 modifiche: scegli un momento più vicino o un solo posto.", far: "Si può tornare indietro al massimo di 60 giorni.", missing: "Serve prima l'aggiornamento del database.", error: "Non è riuscito. Riprova." }, why: { changed: "cambiate di nuovo dopo", gone: "non ci sono più", state: "stato di ordini e pagamenti", done: "già annullate", insert: "aggiunte da zero", forbidden: "senza permesso", error: "errore" } as Record<string, string>,
    keep: "Per quanto tenere lo storico", days: "{n} giorni", saved: "Salvato" },
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));
/** A moment as the field «day and hour» wants it, in the hour of whoever looks. */
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const KEEP = [30, 60, 90, 120, 180, 365, 730];

export function ChangesLog({ lines, t, keep, older, on: on1, off: off1 }: { lines: LogLine[]; t: LogText; /** The words «on» and «off» already written in the lines. */ on: string; off: string; keep: number; older?: string }) {
  const loc = useLocale(), x = X[loc as Loc] ?? X.en, toast = useToast();
  const [q, setQ] = useState(""), [who, setWho] = useState(""), [area, setArea] = useState(""), [age, setAge] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [ask, setAsk] = useState<{ id: number; force: boolean } | null>(null);
  const [say, setSay] = useState<{ id: number; r: UndoResult } | null>(null);
  const [sel, setSel] = useState<number[]>([]), [wide, setWide] = useState<number[]>([]), [all, setAll] = useState<number | null>(null), L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const [back, setBack] = useState<{ at: string; n: number | null }>({ at: "", n: null }), [told, setTold] = useState("");
  const [now] = useState(() => Date.now());
  const [busy, go] = useTransition();
  const router = useRouter();
  const people = useMemo(() => [...new Map(lines.filter((l) => l.uid).map((l) => [l.uid, l.who]))], [lines]);
  const areas = useMemo(() => [...new Map(lines.map((l) => [l.tbl, l.area]))].sort((a, b) => a[1].localeCompare(b[1])), [lines]);
  const hit = finder(q);
  const list = lines.filter((l) => (!who || l.uid === who) && (!area || l.tbl === area) && (!age || now - Date.parse(l.at) < age * 864e5) && (!hit || hit(`${l.who} ${l.area} ${l.what} ${l.list.map((d) => `${d.path} ${d.from} ${d.to}`).join(" ")}`)));
  const undo = (id: number, force: boolean) => go(async () => {
    const r = await undoChange(id, force);
    setSay({ id, r }); setAsk(r === "changed" ? { id, force: true } : null);
    if (r === "ok") router.refresh();
  });
  // The newest first: the older ones find what they left.
  const undoMany = (some?: number[]) => go(async () => {
    const ids = [...(some ?? sel)].sort((a, b) => b - a); let n = 0;
    for (const id of ids) if ((await undoChange(id)) === "ok") n++;
    setSel([]); setAll(null); toast(fill(x.did, { a: n, b: ids.length }), n === ids.length ? undefined : "error"); router.refresh();
  });
  const answer = (r: BackReply & { ok: false }) => { setBack((b) => ({ ...b, n: null })); toast(x.err[r.error], "error"); };
  const askBack = { at: back.at ? new Date(back.at).toISOString() : "", tables: area ? [area] : undefined, user: who || undefined };
  const count = () => go(async () => { setTold(""); const r = await backTo(askBack); if (!r.ok) return answer(r); setBack((b) => ({ ...b, n: r.n })); });
  const doBack = () => go(async () => {
    const r = await backTo(askBack, false);
    if (!r.ok) return answer(r);
    const skip = Object.entries(r.skip ?? {}).map(([k, n]) => `${x.why[k] ?? k} ${n}`).join(", ");
    setTold(fill(x.ok, { a: r.done ?? 0, b: r.n }) + (skip ? ` ${fill(x.skip, { x: skip })}` : "")); setBack((b) => ({ ...b, n: null })); router.refresh();
  });
  const set = (at: string) => { setTold(""); setBack({ at, n: null }); };
  const quick: [string, () => Date][] = [[x.hour, () => new Date(Date.now() - 36e5)], [x.morn, () => { const d = new Date(); d.setHours(6, 0, 0, 0); return d; }], [x.yest, () => new Date(Date.now() - 864e5)], [x.wk, () => new Date(Date.now() - 7 * 864e5)]];
  const field = cn(inputClass, "h-12");
  return (
    <div className="space-y-4">
    <Card title={x.title}>
      <p className="-mt-1 max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{x.lead}</p>
      <div className="mt-4 flex flex-wrap gap-2">{quick.map(([n, d]) => <button key={n} type="button" onClick={() => set(local(d()))} className={cn(btnGhost, "h-11")}>{n}</button>)}</div>
      <div className="mt-4 grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block min-w-0 text-sm">{x.at}<input id="log-back" type="datetime-local" value={back.at} onChange={(e) => set(e.target.value)} className={cn(field, "mt-1.5")} /></label>
        <label className="block min-w-0 text-sm">{x.area}<select value={area} onChange={(e) => { setArea(e.target.value); setBack((b) => ({ ...b, n: null })); }} className={cn(field, "mt-1.5")}><option value="">{x.areas}</option>{areas.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="block min-w-0 text-sm">{x.who}<select value={who} onChange={(e) => { setWho(e.target.value); setBack((b) => ({ ...b, n: null })); }} className={cn(field, "mt-1.5")}><option value="">{x.all}</option>{people.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <button type="button" disabled={busy || !back.at} onClick={count} className={cn(btnPrimary, "!h-12")}>{x.look}</button>
      </div>
      {back.n !== null && (back.n === 0 ? <p role="status" className="mt-4 text-[15px]">{x.zero}</p> : <div className="mt-4 rounded-lg bg-black/[0.03] p-4 dark:bg-white/[0.04]"><p role="status" className="text-[15px] leading-relaxed">{fill(x.sure, { n: back.n > 500 ? "500+" : back.n })}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={doBack} className={cn(btnPrimary, "h-11")}>{busy ? t.undoing : x.yes}</button><button type="button" onClick={() => setBack({ at: back.at, n: null })} className={cn(btnGhost, "h-11")}>{x.no}</button></div></div>)}
      {told && <p role="status" className="mt-4 text-[15px]">{told}</p>}
    </Card>
    <Card>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className={field} />
        <select aria-label={x.when} value={age} onChange={(e) => setAge(Number(e.target.value))} className={field}><option value={0}>{x.any}</option><option value={1}>{x.day}</option><option value={7}>{x.week}</option></select>
      </div>
      {sel.length > 0 && <div className="sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#C6A15B]/50 bg-[#FBF8F2] p-2 dark:bg-[#1E1B22]"><button type="button" disabled={busy} onClick={() => undoMany()} className={cn(btnPrimary, "h-11")}>{busy ? t.undoing : fill(x.undoN, { n: sel.length })}</button><button type="button" onClick={() => setSel([])} className={cn(btnGhost, "h-11")}>{x.none}</button></div>}
      {!list.length && <p className="py-8 text-sm text-black/55 dark:text-white/55">{t.empty}</p>}
      <ol className="divide-y divide-black/[0.06] dark:divide-white/10">
        {groups(list).flatMap((g) => {
          const many = g.length > 1, first = g[0]!, shut = many && !wide.includes(first.id), can = g.filter((l) => !l.undone && l.op !== "insert");
          const head = many ? (
            <li key={`g${first.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <button type="button" aria-expanded={!shut} onClick={() => setWide((o) => (shut ? [...o, first.id] : o.filter((i) => i !== first.id)))} className="flex min-h-11 min-w-0 flex-1 basis-64 items-center gap-3 pl-1 text-left"><span aria-hidden className={cn("grid h-8 min-w-8 shrink-0 place-items-center rounded-full bg-[#C6A15B]/20 px-1.5 text-sm tabular-nums", first.undone && "opacity-50")}>{g.length}</span><span className="min-w-0 flex-1"><span className={cn("block text-[16px] leading-snug break-words", first.undone && "line-through opacity-60")}>{first.who}: {sentenceN(g, L)}</span><span className="block text-[13px] text-black/55 dark:text-white/55">{first.when}{first.undone ? `, ${t.undone}` : ""}</span></span></button>
              {can.length > 0 && (all === first.id ? <span className="flex gap-2"><button type="button" disabled={busy} onClick={() => undoMany(can.map((l) => l.id))} className={cn(btnGhost, "h-11")}>{busy ? t.undoing : t.yes}</button><button type="button" onClick={() => setAll(null)} className={cn(btnGhost, "h-11")}>{t.no}</button></span> : <button type="button" onClick={() => setAll(first.id)} className="min-h-11 text-[15px] underline underline-offset-4">{t.undo} ({can.length})</button>)}
            </li>
          ) : null;
          return [head, ...(shut ? [] : g.map((l) => {
          const on = open === l.id;
          return (
            <li key={l.id} className={cn("py-3", many && "!border-t-0 pl-6")}>
              <div className="flex items-center gap-1">
              {!l.undone && l.op !== "insert" ? <label className="grid h-11 w-9 shrink-0 cursor-pointer place-items-center"><input type="checkbox" aria-label={fill(x.pick, { x: `${l.area}, ${l.what}` })} checked={sel.includes(l.id)} onChange={(e) => setSel((o) => (e.target.checked ? [...o, l.id] : o.filter((i) => i !== l.id)))} className="h-5 w-5 accent-[#B08D57]" /></label> : <span className="w-9 shrink-0" />}
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : l.id)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
                <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full", l.undone ? "bg-black/20 dark:bg-white/25" : l.op === "delete" ? "bg-red-500" : l.op === "insert" ? "bg-emerald-500" : "bg-[#C6A15B]")} />
                <span className="min-w-0 flex-1"><span className={cn("block text-[15px] leading-snug break-words", l.undone && "line-through opacity-60")}>{many ? sentence(l, L, on1, off1) : `${l.who}: ${sentence(l, L, on1, off1)}`}</span><span className="block text-xs text-black/50 dark:text-white/50">{l.area}, {l.when}{l.undone ? `, ${t.undone}` : ""}</span></span>
                <span className="shrink-0 text-xs underline underline-offset-4">{on ? t.hide : t.show}</span>
              </button>
              {!on && !l.undone && l.op !== "insert" && <button type="button" onClick={() => { setOpen(l.id); setAsk({ id: l.id, force: false }); }} className="ml-2 min-h-11 shrink-0 text-[15px] underline underline-offset-4">{t.undo}</button>}
              </div>
              {on && (
                <div className="mt-2 rounded-lg bg-black/[0.03] p-4 dark:bg-white/[0.04]">
                  {l.op === "update" && (
                    <dl className="space-y-3 text-[13px]">
                      {l.list.map((d, i) => (
                        <div key={i} className="grid gap-1 md:grid-cols-[180px_1fr_1fr] md:gap-4">
                          <dt className="font-medium break-words">{d.path || "—"}</dt>
                          <dd className="min-w-0 break-words text-red-800 dark:text-red-300"><span className="opacity-60">{t.before}: </span>{d.from || t.none}</dd>
                          <dd className="min-w-0 break-words text-emerald-800 dark:text-emerald-300"><span className="opacity-60">{t.after}: </span>{d.to || t.none}</dd>
                        </div>
                      ))}
                      {l.more > 0 && <p className="text-xs opacity-60">{t.more.replace("{n}", String(l.more))}</p>}
                    </dl>
                  )}
                  {!l.undone && l.op !== "insert" && (ask?.id === l.id ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2"><p className="w-full text-[14px]">{ask.force ? t.res.changed : t.sure}</p><button type="button" disabled={busy} onClick={() => undo(l.id, ask.force)} className={btnGhost}>{busy ? t.undoing : ask.force ? t.again : t.yes}</button><button type="button" onClick={() => { setAsk(null); setSay(null); }} className={btnGhost}>{t.no}</button></div>
                  ) : <button type="button" onClick={() => setAsk({ id: l.id, force: false })} className={cn(btnGhost, "mt-4 h-11")}>{t.undo}</button>)}
                  {!ask && <button type="button" onClick={() => { set(local(new Date(Math.floor(Date.parse(l.at) / 60_000) * 60_000))); document.getElementById("log-back")?.scrollIntoView({ block: "center", behavior: "smooth" }); }} className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4 sm:ml-4">{x.here}</button>}
                  {l.op === "insert" && <p className="text-[13px] opacity-70">{t.res.insert}</p>}
                  {say?.id === l.id && say.r !== "changed" && <p role="status" className="mt-3 text-[14px]">{t.res[say.r]}</p>}
                </div>
              )}
            </li>
          );
          }))];
        })}
      </ol>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-black/[0.06] pt-5 dark:border-white/10">
        <label className="block text-sm">{x.keep}<select defaultValue={keep} onChange={(e) => { const n = Number(e.target.value); go(async () => { const ok = await keepChanges(n); toast(ok ? x.saved : x.err.error, ok ? undefined : "error"); }); }} className={cn(field, "mt-1.5 min-w-44")}>{KEEP.map((n) => <option key={n} value={n}>{fill(x.days, { n })}</option>)}</select></label>
        <div className="flex flex-wrap items-center gap-4 text-sm"><span className="text-black/55 dark:text-white/55">{fill(x.cap, { n: lines.length })}</span>{older && <a href={older} className={cn(btnGhost, "h-11")}>{x.older}</a>}</div>
      </div>
    </Card>
    </div>
  );
}
