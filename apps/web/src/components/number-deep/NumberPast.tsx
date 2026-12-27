"use client";
// F44 (switch «numberPast»): the years of a life in rows of nine. Choose one, write what happened, and see the other years with the same number.
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { GOLD_BTN, H2, Kept, lineOf } from "@/components/mine/kit";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { yearNumber, yearRows } from "@/lib/number-more";
import { track } from "@/lib/track";

type Note = { t: string };
export function NumberPast({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberPast"), tm = useTranslations("Mine"), id = useId(), b = useBorn(), line = lineOf(app), { items, put, drop, where, signed } = useItems<Note>("cycle"), [now, setNow] = useState(0), [y, setY] = useState(0), [text, setText] = useState(""), [said, setSaid] = useState<"" | "kept" | "failed">("");
  useEffect(() => setNow(new Date().getFullYear()), []);
  const birth = b.born?.date ?? "", rows = useMemo(() => (birth && now ? yearRows(birth, now) : []), [birth, now]), from = birth ? Number(birth.slice(0, 4)) : 0, n = y && birth ? yearNumber(birth, y) : 0, note = (v: number) => items?.find((i) => i.ref === `${v}`)?.data.t ?? "";
  // A new date: nine years ago, the year that rhymes with this one.
  useEffect(() => { if (birth && now) setY(Math.max(Number(birth.slice(0, 4)), now - 9)); }, [birth, now]);
  useEffect(() => { setText(note(y)); setSaid(""); }, [y, items]); // eslint-disable-line react-hooks/exhaustive-deps
  const same = n ? rows.map((r) => r[n - 1]).filter((v): v is number => !!v && v !== y) : [], back = n ? (() => { let v = now + 1; while (yearNumber(birth, v) !== n) v++; return v; })() : 0;
  const keep = async () => { const s = text.trim().slice(0, 900); if (!s) { if (note(y)) await drop(`${y}`); return; } const ok = await put(`${y}`, { t: s }); setSaid(ok ? "kept" : "failed"); if (ok) track("npast.kept"); };
  return (
    <div className="space-y-14 md:space-y-20">
      <Night pic="past" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#4a3220">
        {rows.length > 0 ? <div className="mt-6"><div aria-hidden className="grid grid-cols-9 gap-1 pb-2 sm:gap-2">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <span key={k} className={cn("text-center font-display text-[1.5rem] leading-none sm:text-[2rem]", k === n ? "text-[#E8CB8F]" : "text-white/45")}>{k}</span>)}</div>
          <div role="group" aria-label={t("pick")} className="space-y-1 sm:space-y-2">{rows.map((r, j) => <div key={j} className="grid grid-cols-9 gap-1 sm:gap-2">{r.map((v, k) => v ? <button key={k} type="button" aria-pressed={v === y} aria-label={`${v}: ${k + 1}`} onClick={() => { setY(v); track("npast.year"); }} className={cn("relative h-11 min-w-0 rounded-lg border text-[14px] tabular-nums transition-colors sm:text-[16px]", v === y ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : k + 1 === n ? "border-[#C9A46A]/70 bg-white/10" : "border-white/14 hover:border-white/45")}><span className="sm:hidden">{`’${String(v).slice(2)}`}</span><span className="hidden sm:inline">{v}</span>{note(v) && <i aria-hidden className={cn("absolute top-1 right-1 h-1.5 w-1.5 rounded-full", v === y ? "bg-[#1A0A14]" : "bg-[#E8CB8F]")} />}</button> : <span key={k} />)}</div>)}</div></div> : undefined}
      </Night>
      {n > 0 && <section key={y} aria-live="polite" className="hov-two-in grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0"><div className="flex items-end justify-between gap-6"><h2 className="font-display text-[clamp(3rem,9vw,5.4rem)] leading-[0.85] tabular-nums">{y}</h2><p className="font-display text-[clamp(3rem,9vw,5.4rem)] leading-[0.85] text-gold tabular-nums">{n}</p></div><p className="mt-3 text-[16px] opacity-75">{y === from ? t("born") : t("age", { n: y - from })}</p><p className="mt-7 font-display text-[clamp(1.4rem,3vw,1.9rem)] leading-snug">{x.say[`past.${n}.was`]}</p><p className="mt-5 text-[17px] leading-relaxed opacity-85">{t("back", { y: back })}</p></div>
        <div className="min-w-0"><label htmlFor={`${id}t`} className="block font-display text-[1.5rem] leading-tight">{x.say[`past.${n}.q`]}</label><textarea id={`${id}t`} rows={5} maxLength={900} value={text} onChange={(e) => { setText(e.target.value); setSaid(""); }} placeholder={t("ph")} className={cn("mt-4 block w-full resize-y rounded-2xl border bg-transparent px-5 py-4 text-[17.5px] leading-relaxed outline-none focus:border-gold", line)} /><div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" disabled={!text.trim() && !note(y)} onClick={() => void keep()} className={GOLD_BTN}>{t("keep")}</button>{said && <span role={said === "failed" ? "alert" : "status"} className="text-[16px]">{said === "kept" ? t("kept") : tm("failed")}</span>}</div><Kept signed={signed} where={where} app={app} here={app ? "/hovapp/number-past" : "/numerology/past"} className="mt-4" /></div>
      </section>}
      {same.length > 0 && <section><h2 className={H2}>{t("sameT", { n })}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("sameX")}</p><ul className={cn("mt-7 border-b", line)}>{same.map((v) => <li key={v} className={cn("grid grid-cols-[92px_minmax(0,1fr)] items-baseline gap-x-6 border-t py-5 sm:grid-cols-[150px_minmax(0,1fr)]", line)}><button type="button" onClick={() => { setY(v); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="min-h-11 text-left font-display text-[1.8rem] leading-none text-gold tabular-nums hover:underline">{v}</button><p className={cn("min-w-0 text-[17px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]", !note(v) && "opacity-60")}>{note(v) || (v === now ? t("nowYear") : t("empty"))}</p></li>)}</ul></section>}
    </div>
  );
}
