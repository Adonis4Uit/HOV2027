"use client";
// H28 (switch «arcLetter»): once a year, on the birthday, the arcanum at the centre of the Matrix writes a letter in the first person.
import { Speak } from "@/components/ui/Speak";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { PrintButton } from "@/components/ui/PrintButton";
import { H2, Kept, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { matrixPro, yearOf } from "@/lib/matrix-pro";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { DoorCard, useArc } from "./bits";

type Answer = { a: string };
/** The birthday a person last had, and the next one. */
const birthdays = (date: string, now: Date) => { const [, m, d] = date.split("-").map(Number) as [number, number, number], at = (y: number) => new Date(y, m - 1, d, 9); const y = at(now.getFullYear()) <= now ? now.getFullYear() : now.getFullYear() - 1; return { last: at(y), next: at(y + 1), year: y }; };

export function ArcLetter({ app }: { app?: boolean }) {
  const t = useTranslations("ArcLetter"), tm = useTranslations("Mine"), fmt = useFormatter(), b = useBorn(), arc = useArc(), line = lineOf(app), date = b.born?.date ?? "", [now, setNow] = useState<Date | null>(null), [open, setOpen] = useState(false), [name, setName] = useState(""), { items, put, where, signed } = useItems<Answer>("arcletter"), [text, setText] = useState(""), [said, setSaid] = useState("");
  useEffect(() => { setNow(new Date()); setOpen(false); }, [date]);
  const m = useMemo(() => (date ? matrixPro(date) : null), [date]), days = date && now ? birthdays(date, now) : null, ref = days ? String(days.year) : "", had = items?.find((i) => i.ref === ref), older = (items ?? []).filter((i) => i.ref !== ref).sort((x, y) => Number(y.ref) - Number(x.ref));
  useEffect(() => { setText(had?.data.a ?? ""); setSaid(""); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [ref, had?.ref]);
  const me = m?.E ?? 1, guest = date && days ? yearOf(date, days.year) : 1, day = (d: Date) => fmt.dateTime(d, { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="space-y-16 md:space-y-24">
      {!m || !days ? <Night pic="tile.letterarc" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#4a2517" /> :
      <div className="overflow-hidden rounded-[26px] p-4 text-[#F3E9DD] sm:p-10 lg:p-14" style={{ background: "radial-gradient(110% 80% at 50% 0%, #4a2517 0%, #160d14 65%)" }}>
        <h1 className="px-2 text-center text-[17px] text-white/75">{t("title")}</h1>
        {!open ? <div className="mx-auto max-w-xl py-8 text-center">
          <button type="button" onClick={() => { setOpen(true); track("arcletter.open"); }} aria-label={t("open")} className="group relative mx-auto block aspect-[8/5] w-full max-w-[460px] rounded-[10px] bg-[#EFE3CC] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] transition-transform duration-500 hover:-translate-y-1.5">
            <svg viewBox="0 0 320 200" className="absolute inset-0 h-full w-full" aria-hidden><path d="M0 0 160 112 320 0" fill="#E4D4B4" stroke="#B99A63" strokeOpacity=".5" /><path d="M0 200 128 92M320 200 192 92" stroke="#B99A63" strokeOpacity=".4" fill="none" /></svg>
            <span className="absolute top-[56%] left-1/2 grid h-[84px] w-[84px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#A23A53,#5E1329)] font-display text-[1.9rem] text-[#F2D9A8] shadow-[0_10px_24px_-8px_rgba(0,0,0,.7)] transition-transform group-hover:scale-105">{me}</span></button>
          <p className="mt-9 font-display text-[clamp(1.7rem,4.8vw,2.7rem)] leading-tight text-balance">{t("from", { name: arc.name(me) })}</p><p className="mt-3 text-[17px] text-white/75">{t("dated", { d: day(days.last) })}</p>
          <label className="mx-auto mt-7 block max-w-xs text-left text-[15.5px] text-white/75">{t("name")}<input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} className="mt-2 block h-14 w-full rounded-xl border border-white/25 bg-white/[0.04] px-4 text-[17px] text-white outline-none focus:border-[#C9A46A]" /></label>
          <button type="button" onClick={() => { setOpen(true); track("arcletter.open"); }} className="mt-6 inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14]">{t("open")}</button></div>
        : <article data-print-area className="hov-rise mx-auto mt-7 max-w-2xl rounded-[10px] bg-[#F6EEDD] px-6 py-9 text-[#2B1B14] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] sm:px-14 sm:py-14">
          <div className="flex items-start justify-between gap-6"><p className="text-[15.5px] text-[#7A5A3A]">{day(days.last)}</p><DoorCard n={me} app sizes="90px" className="w-[72px] shrink-0 sm:w-[88px]" /></div>
          <div className="mt-4 space-y-5 font-display text-[1.32rem] leading-[1.55] sm:text-[1.45rem]"><p>{name.trim() ? t("dear", { name: name.trim() }) : t("hello")}</p><p>{t(`l.${me as 1}.a`)}</p><p>{t(`l.${me as 1}.b`)}</p><p>{guest === me ? t("guestSame") : t("guest", { name: arc.name(guest) })} {t(`g.${guest as 1}`)}</p><p>{t(`l.${me as 1}.c`)}</p><p>{t("bye")}<br /><span className="text-[1.15em] italic">{arc.name(me)}</span></p></div></article>}
        {open && <div className="mt-7 flex flex-wrap items-center justify-center gap-4"><PrintButton className="h-13 border-white/30 text-[15px] tracking-normal normal-case" /><button type="button" onClick={() => setOpen(false)} className="min-h-12 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("fold")}</button></div>}
      </div>}
      {m && days && open && <section className={cn("grid gap-x-14 gap-y-6 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("replyT")}</h2><div><p className="max-w-2xl text-[17.5px] leading-relaxed">{t("replyX")}</p>
        <textarea rows={5} maxLength={1500} value={text} aria-label={t("replyT")} onChange={(e) => { setText(e.target.value); setSaid(""); }} className={cn("mt-5 block w-full max-w-2xl resize-y rounded-2xl border bg-transparent px-4 py-3 text-[17.5px] leading-relaxed", line)} /><Speak value={text} max={1500} onText={(v) => { setText(v); setSaid(""); }} />
        <button type="button" disabled={!text.trim()} onClick={() => void put(ref, { a: text.trim().slice(0, 1500) }).then((ok) => { setSaid(ok ? "ok" : "no"); if (ok) track("arcletter.reply"); })} className="mt-4 inline-flex min-h-14 items-center rounded-full bg-[#7A1E4E] px-8 text-[17px] text-white disabled:opacity-50">{t("keep")}</button>
        {said && <p role="status" className="mt-3 text-[16px]">{said === "ok" ? t("kept") : tm("failed")}</p>}<Kept signed={signed} where={where} app={app} here={app ? "/hovapp/arc-letter" : "/matrix/letter"} className="mt-3" />
        {older.length > 0 && <ul className="mt-8">{older.map((i) => <li key={i.ref} className={cn("border-t py-5", line)}><p className="font-display text-[1.4rem]">{i.ref}</p><p className="mt-1 text-[17px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{i.data.a}</p></li>)}</ul>}</div></section>}
      {m && days && <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("nextT")}</h2><div><p className="text-[17.5px] leading-relaxed">{t("nextX", { d: day(days.next), name: arc.name(yearOf(date, days.year + 1)) })}</p><div className="mt-5"><AddToCalendar title={t("ics")} start={days.next.toISOString()} minutes={30} /></div><button type="button" onClick={() => b.setEdit(!b.edit)} className="mt-4 min-h-12 text-[16px] underline underline-offset-[6px]">{t("change")}</button></div></section>}
      {m && b.edit && <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly />}
    </div>
  );
}
