"use client";
// Idea 25 of N48 (switch «cameTrue»): the readings she kept. After thirty days each one asks if it went that way; the answers make a small count.
import { Speak } from "@/components/ui/Speak";
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { type Item, useItems } from "@/lib/my-items";

import { againOn, dueOn, type Reading } from "./KeepReading";
import { GOLD_BTN, H2, Kept, lineOf, MiniCard, Opening, useCardName } from "./kit";

type R = Item<Reading>;
const ANSWERS = ["yes", "part", "no"] as const;

export function AfterReading({ app, ours }: { app?: boolean; /** Meaning of the 78 cards: [upright, reversed], for the second look. */ ours?: Record<number, [string, string]> }) {
  const t = useTranslations("AfterReading"), { items, put, drop, where, signed } = useItems<Reading>("reading"), { name } = useCardName();
  const now = Date.now(), all = items ?? [], open = all.filter((r) => !r.data.answer), due = open.filter((r) => dueOn(r.at).getTime() <= now).reverse(), wait = open.filter((r) => dueOn(r.at).getTime() > now).reverse(), told = all.filter((r) => r.data.answer);
  const yes = told.filter((r) => r.data.answer === "yes"), part = told.filter((r) => r.data.answer === "part"), seen = new Map<number, number>();
  yes.forEach((r) => r.data.cards.forEach((c) => seen.set(c.n, (seen.get(c.n) ?? 0) + 1)));
  const best = [...seen].sort((a, b) => b[1] - a[1])[0], top = best && best[1] > 1 ? best[0] : 0, line = lineOf(app), here = app ? "/hovapp/after" : "/tarot/after", cards = app ? "/hovapp/oracle#tarot" : "/tarot#room";
  const far = useFeature("rereadLater"), old = far ? all.filter((r) => againOn(r.at).getTime() <= now) : [], fresh = old.filter((r) => !r.data.again).reverse(), seenAgain = old.filter((r) => r.data.again), nextFar = far && !old.length && all.length ? all[all.length - 1]! : null, fmt = useFormatter();
  const row = { app, onSave: (r: R, d: Reading) => put(r.ref, d, r.at), onDrop: (r: R) => void drop(r.ref) };
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow="#472036" art={<div aria-hidden className="relative mx-auto hidden aspect-[5/4] w-full max-w-[430px] lg:block">{(all[0]?.data.cards.slice(0, 3) ?? [{ n: 17 }, { n: 10 }, { n: 19 }]).map((c, i, a) => <span key={i} className="absolute top-[8%] w-[40%]" style={{ left: `${a.length === 1 ? 30 : i * 30}%`, transform: `rotate(${(i - (a.length - 1) / 2) * 9}deg) translateY(${Math.abs(i - (a.length - 1) / 2) * 7}%)`, zIndex: i === 1 ? 2 : 1 }}><MiniCard c={c} alt={false} sizes="180px" /></span>)}</div>}>
        {items && !all.length ? <><p className="mt-8 font-display text-[1.55rem] leading-tight">{t("empty")}</p><p className="mt-2 max-w-md text-[17px] leading-relaxed text-white/80">{t("emptyText")}</p><Link href={cards} className={cn(GOLD_BTN, "mt-7")}>{t("toCards")}<Icon name="arrow" className="h-4 w-4" /></Link></> : <Link href={cards} className="mt-7 inline-flex min-h-12 items-center gap-2.5 text-[17px] text-[#E8CB8F] underline underline-offset-[6px]">{t("toCards")}<Icon name="arrow" className="h-4 w-4" /></Link>}
        {items && <Kept signed={signed} where={where} app={app} here={here} className="mt-6 text-white" />}
      </Opening>

      {due.length > 0 && <section><h2 className={H2}>{t("due")}</h2><div className="mt-8 space-y-6">{due.map((r) => <Told key={r.ref} r={r} {...row} open />)}</div></section>}

      {(old.length > 0 || nextFar) && <section id="again" className="scroll-mt-32">
        <h2 className={H2}>{t("againT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-80">{old.length ? t("againX") : t("againWait", { date: fmt.dateTime(againOn(nextFar!.at), { day: "numeric", month: "long", year: "numeric" }) })}</p>
        <div className="mt-8 space-y-6">{[...fresh, ...seenAgain].map((r) => <Again key={r.ref} r={r} app={app} ours={ours} onSave={row.onSave} />)}</div>
      </section>}

      {told.length > 0 && <section>
        <h2 className={H2}>{t("done")}</h2>
        <div className={cn("mt-6 flex h-3 overflow-hidden rounded-full border", line)} aria-hidden><span className="bg-[#C9A46A]" style={{ width: `${(yes.length / told.length) * 100}%` }} /><span className="bg-[#C9A46A]/40" style={{ width: `${(part.length / told.length) * 100}%` }} /></div>
        <p className="mt-4 text-[17.5px] leading-relaxed">{t("sum", { yes: yes.length, part: part.length, all: told.length })}</p>
        {top > 0 && <p className="mt-1 text-[17px] leading-relaxed opacity-85">{t("top", { card: name({ n: top }) })}</p>}
        <div className={cn("mt-8 border-b", line)}>{told.map((r) => <Told key={r.ref} r={r} {...row} />)}</div>
      </section>}

      {wait.length > 0 && <section><h2 className={H2}>{t("wait")}</h2><div className={cn("mt-8 border-b", line)}>{wait.map((r) => <Told key={r.ref} r={r} {...row} />)}</div></section>}
    </div>
  );
}

/** E47: the reading of three months ago beside the one of today: same cards, what one knew then and what one knows now. */
function Again({ r, app, ours, onSave }: { r: R; app?: boolean; ours?: Record<number, [string, string]>; onSave: (r: R, d: Reading) => Promise<boolean> }) {
  const t = useTranslations("AfterReading"), tm = useTranslations("Mine"), fmt = useFormatter(), { name } = useCardName(), id = useId(), d = r.data, [note, setNote] = useState(d.again?.note ?? ""), [edit, setEdit] = useState(!d.again), [bad, setBad] = useState(false), line = lineOf(app), day = (x: string | Date) => fmt.dateTime(new Date(x), { day: "numeric", month: "long", year: "numeric" });
  const save = async () => { if (!note.trim()) return; setBad(false); if (await onSave(r, { ...d, again: { at: new Date().toISOString().slice(0, 10), note: note.trim().slice(0, 1500) } })) setEdit(false); else setBad(true); };
  return (
    <article className={cn("overflow-hidden rounded-[24px] border lg:grid lg:grid-cols-2", line)}>
      <div className="p-5 sm:p-8">
        <p className="font-display text-[1.5rem] leading-tight">{t("then")}</p><p className="mt-1 text-[15.5px] opacity-70">{day(r.at)}</p>
        <h3 className="mt-5 font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight text-balance">{d.q ?? t("noQ")}</h3>
        <ol className={cn("mt-6 grid gap-4", d.cards.length > 3 ? "grid-cols-4 sm:grid-cols-5" : "max-w-md grid-cols-3")}>{d.cards.map((c, i) => <li key={i} className="min-w-0"><MiniCard c={c} sizes="150px" /><p className="mt-2.5 text-[14px] leading-snug opacity-70 hyphens-auto">{d.pos[i]}</p></li>)}</ol>
        {d.answer ? <><p className="mt-6 flex items-center gap-3 text-[17px]"><span aria-hidden className={cn("h-3 w-3 shrink-0 rounded-full border border-[#C9A46A]", d.answer === "yes" ? "bg-[#C9A46A]" : d.answer === "part" && "bg-[#C9A46A]/40")} />{t(d.answer)}</p>{d.note && <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line opacity-85">{d.note}</p>}</> : <p className="mt-6 text-[16.5px] leading-relaxed opacity-70">{t("noTold")}</p>}
      </div>
      <div className="bg-[#21101c] p-5 text-[#F3E9DD] sm:p-8">
        <p className="font-display text-[1.5rem] leading-tight text-[#E3C98F]">{t("today")}</p><p className="mt-1 text-[15.5px] text-white/70">{d.again && !edit ? t("againDone", { date: day(d.again.at) }) : day(new Date())}</p>
        {ours && <dl className="mt-5">{d.cards.slice(0, 10).map((c, i) => ours[c.n] && <div key={i} className="border-t border-white/15 py-3.5"><dt className="text-[17px] text-[#E3C98F]"><CardName t={name(c)} /></dt><dd className="mt-1 text-[16.5px] leading-relaxed text-white/85">{ours[c.n]![c.rev ? 1 : 0]}</dd></div>)}</dl>}
        {edit ? <><label htmlFor={id} className="mt-5 block font-display text-[1.45rem] leading-snug text-balance">{t("againQ")}</label>
          <textarea id={id} rows={5} maxLength={1500} value={note} placeholder={t("againPh")} onChange={(e) => setNote(e.target.value)} className="mt-4 block w-full rounded-2xl bg-[#FBF5EA] p-4 text-[17px] leading-relaxed text-[#2A1A20] outline-none placeholder:text-[#2A1A20]/50 focus:ring-2 focus:ring-[#C9A46A]" /><Speak value={note} max={1500} onText={setNote} />
          <button type="button" disabled={!note.trim()} onClick={() => void save()} className={cn(GOLD_BTN, "mt-5 disabled:opacity-45")}>{t("againSave")}</button>{bad && <p role="alert" className="mt-3 text-[16px]">{tm("failed")}</p>}</>
          : <><p className="mt-5 rounded-2xl bg-[#FBF5EA] p-5 text-[17.5px] leading-relaxed whitespace-pre-line text-[#2A1A20]">{d.again?.note}</p><button type="button" onClick={() => setEdit(true)} className="mt-3 min-h-12 text-[16px] underline underline-offset-[6px] hover:text-[#E3C98F]">{t("againEdit")}</button></>}
      </div>
    </article>
  );
}

/** One reading: question, cards in their places, and the answer (to give, or given). */
function Told({ r, app, open, onSave, onDrop }: { r: R; app?: boolean; open?: boolean; onSave: (r: R, d: Reading) => Promise<boolean>; onDrop: (r: R) => void }) {
  const t = useTranslations("AfterReading"), tm = useTranslations("Mine"), fmt = useFormatter(), { arcanum, name, lang } = useCardName(), id = useId(), d = r.data;
  const [edit, setEdit] = useState(false), [ans, setAns] = useState(d.answer), [note, setNote] = useState(d.note ?? ""), [sure, setSure] = useState(false), [bad, setBad] = useState(false), line = lineOf(app), asking = open || edit, due = dueOn(r.at), day = (x: string | Date) => fmt.dateTime(new Date(x), { day: "numeric", month: "long", year: "numeric" });
  const save = async () => { if (!ans) return; setBad(false); if (await onSave(r, { ...d, answer: ans, note: note.trim().slice(0, 1000) || undefined, told: new Date().toISOString().slice(0, 10) })) setEdit(false); else setBad(true); };
  return (
    <article className={cn(open ? "rounded-[24px] border p-5 sm:p-8" : "border-t py-7", line)}>
      <p className="text-[15px] opacity-70">{day(r.at)}{!d.answer && !open && <> · {t("open", { date: day(due) })}</>}</p>
      <h3 className="mt-1.5 max-w-3xl font-display text-[clamp(1.5rem,4vw,2.1rem)] leading-tight">{d.q ?? t("noQ")}</h3>
      <ol className={cn("mt-5 grid gap-4", d.cards.length > 5 ? "grid-cols-4 sm:grid-cols-5 lg:grid-cols-10" : "grid-cols-3 sm:grid-cols-5")}>
        {d.cards.map((c, i) => <li key={i} className="min-w-0"><MiniCard c={c} sizes="150px" /><p className="mt-2.5 text-[13.5px] leading-snug opacity-70 hyphens-auto">{d.pos[i]}</p><p className="text-[15px] leading-snug hyphens-auto"><CardName t={name(c)} /></p></li>)}
      </ol>
      {open && d.cards.length <= 5 && <ul className="mt-6 max-w-3xl space-y-3">{d.cards.map((c, i) => { const a = arcanum(c.n), s = c.rev ? a.shadow[lang] : a.style[lang]; return s ? <li key={i} className="text-[17px] leading-relaxed"><span className="opacity-70">{d.pos[i]}: </span>{s}</li> : null; })}</ul>}
      {!asking && d.answer && <div className="mt-5 max-w-3xl"><p className="flex items-center gap-3 text-[17px]"><span aria-hidden className={cn("h-3 w-3 shrink-0 rounded-full border border-[#C9A46A]", d.answer === "yes" ? "bg-[#C9A46A]" : d.answer === "part" && "bg-[#C9A46A]/40")} />{t(d.answer)}</p>{d.note && <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line opacity-85">{d.note}</p>}</div>}
      {asking && <div className="mt-7 max-w-3xl">
        <p className="font-display text-[1.6rem] leading-tight">{t("ask")}</p>
        <div role="group" aria-label={t("ask")} className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">{ANSWERS.map((k) => <button key={k} type="button" aria-pressed={ans === k} onClick={() => setAns(k)} className={cn("min-h-13 rounded-full border px-6 text-[16.5px] transition-colors", ans === k ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : cn(line, "hover:border-[#C9A46A]"))}>{t(k)}</button>)}</div>
        <label htmlFor={id} className="mt-6 block text-[15px] opacity-75">{t("note")}</label>
        <textarea id={id} rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={cn("mt-2 block w-full rounded-2xl border bg-transparent p-4 text-[17px] leading-relaxed outline-none focus:border-[#C9A46A]", app ? "border-white/25" : "border-ink/25")} /><Speak value={note} max={1000} onText={setNote} />
        <button type="button" disabled={!ans} onClick={() => void save()} className={cn(GOLD_BTN, "mt-5")}>{t("save")}</button>
        {bad && <p role="alert" className="mt-3 text-[16px]">{tm("failed")}</p>}
      </div>}
      <div className="mt-4 flex flex-wrap gap-x-7 text-[15.5px]">
        {!asking && <button type="button" onClick={() => setEdit(true)} className="min-h-12 underline underline-offset-[6px] hover:text-gold">{t(d.answer ? "change" : "early")}</button>}
        <button type="button" onClick={() => (sure ? onDrop(r) : setSure(true))} onBlur={() => setSure(false)} className={cn("min-h-12 underline-offset-[6px] hover:underline", sure ? (app ? "text-[#F0A79A]" : "text-[#a3301f] dark:text-[#F0A79A]") : "opacity-70")}>{tm(sure ? "sure" : "remove")}</button>
      </div>
    </article>
  );
}
