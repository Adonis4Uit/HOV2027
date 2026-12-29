"use client";
/** /matrix/year-code (switch «yearCode»): the three numbers of a year of life, alone or in two, and the years that follow. */
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { MiniCard } from "@/components/mine/kit";
import { okBirth } from "@/lib/born";
import { cn } from "@/lib/cn";
import { ageOn, matrixPro, pairYear, yearCode } from "@/lib/matrix-pro";
import type { Payment } from "@/lib/settings";
import { track } from "@/lib/track";
import { useYear } from "./hooks";
import { PackBar, PackGate } from "./PackGate";

const H = "font-display text-[clamp(2.1rem,5.2vw,3.4rem)] leading-[1.02] text-balance";
export function YearCodePage({ payment, free, app }: { payment: Payment; /** Years read without the pack. */ free: number; app?: boolean }) {
  const t = useTranslations("YearCode"), b = useBorn(), [off, setOff] = useState(0), [other, setOther] = useState(""), line = app ? "border-white/15" : "border-hairline";
  const m = useMemo(() => (b.born ? matrixPro(b.born.date) : null), [b.born]), age0 = b.born ? ageOn(b.born.date) : 0, years = useMemo(() => (m ? Array.from({ length: 12 }, (_, i) => yearCode(m, age0 + i)) : []), [m, age0]), y = years[off];
  const o = useMemo(() => (okBirth(other) ? yearCode(matrixPro(other), ageOn(other)) : null), [other]), two = y && o ? pairYear(years[0]!, o) : null;
  const q = useYear(y ? [y.what, y.why, y.sum, ...(o && two ? [o.sum, two] : [])] : []), T = q.v?.t, open = !!q.v?.full || off < free, name = (n: number) => T?.[n]?.name ?? "…";
  const from = b.born ? Number(b.born.date.slice(0, 4)) : 0;
  return (
    <div className="space-y-16 md:space-y-24">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#1f2a4a" pic="tile.yearcode">
        {y ? <>
          <p className="mt-5 text-[18px] text-[#E8CB8F]">{t("age", { n: y.age })} · {from + y.age}–{from + y.age + 1}</p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-display text-[clamp(3rem,11vw,6.2rem)] leading-[0.95] tabular-nums"><span>{y.what}</span><span className="text-white/45">+</span><span>{y.why}</span><span className="text-white/45">=</span><span className="text-[#E8CB8F]">{y.sum}</span></p>
          <p className="mt-4 max-w-xl text-[18px] leading-relaxed text-white/85">{t("sumIs", { n: y.sum, name: name(y.sum) })}</p></> : undefined}
      </Night>
      <PackBar app={app} />

      {y && <>
        <section>
          <div role="group" aria-label={t("yearsT")} className="hov-scroll-x -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">{years.map((x, i) => <button key={x.age} type="button" aria-pressed={i === off} onClick={() => { setOff(i); track("yearcode.year"); }} className={cn("flex min-h-[6rem] w-[5.6rem] shrink-0 flex-col items-center justify-center rounded-[16px] border transition-colors", i === off ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}><span className="font-display text-[1.5rem] leading-none tabular-nums">{x.sum}</span><span className="mt-1.5 text-[14.5px] opacity-80">{from + x.age}</span>{!q.v?.full && i >= free && <Icon name="lock" className="mt-2 h-3 w-3 opacity-60" />}</button>)}</div>
          {open ? (
            <ol key={off} className="hov-two-in mt-10">{([["what", y.what, T?.[y.what]?.a], ["why", y.why, T?.[y.why]?.why], ["sum", y.sum, T?.[y.sum]?.o]] as const).map(([k, n, text]) => (
              <li key={k} className={cn("grid items-start gap-x-10 gap-y-4 border-t py-8 md:grid-cols-[7.5rem_minmax(0,1fr)]", line)}>
                <div className="w-24 md:w-full"><MiniCard c={{ n }} sizes="120px" /></div>
                <div><h2 className="text-[17px] text-gold">{t(`k.${k}`)}</h2><p className="mt-1 font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-tight">{n} · {name(n)}</p><p className="mt-3 max-w-2xl text-[18.5px] leading-relaxed">{text ?? "…"}</p><p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t(`h.${k}`, { a: y.age, b: (y.age + 40) % 80 })}</p></div>
              </li>
            ))}</ol>
          ) : <p className="mt-10 flex max-w-2xl items-start gap-3 text-[18px] leading-relaxed"><Icon name="lock" className="mt-1 h-5 w-5 shrink-0 text-gold" />{t("shut")}</p>}
          {q.bad && <p role="alert" className="mt-6 text-[17px]">{t("bad")} <button type="button" onClick={q.again} className="underline underline-offset-[6px] hover:text-gold">{t("again")}</button></p>}
        </section>

        <section id="two" className="grid scroll-mt-28 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div><h2 className={H}>{t("twoT")}</h2><p className="mt-4 text-[17.5px] leading-relaxed opacity-85">{t("twoX")}</p>
            <label className="mt-6 block max-w-xs text-[16px]">{t("twoDate")}<input type="date" min="1920-01-01" max={new Date().toISOString().slice(0, 10)} value={other} onChange={(e) => setOther(e.target.value)} className={cn("mt-2 block h-14 w-full rounded-xl border bg-transparent px-4 text-[17px] outline-none focus:border-gold", app ? "border-white/25 [color-scheme:dark]" : "border-ink/25 dark:[color-scheme:dark]")} /></label></div>
          {o && two ? <div className="hov-two-in"><p className="font-display text-[clamp(2.6rem,8vw,4.6rem)] leading-none tabular-nums">{years[0]!.sum} <span className="opacity-40">+</span> {o.sum} <span className="opacity-40">=</span> <span className="text-gold">{two}</span></p>
            {q.v?.full ? <><p className="mt-5 font-display text-[1.9rem] leading-tight">{name(two)}</p><p className="mt-3 text-[18.5px] leading-relaxed">{T?.[two]?.a}</p><p className="mt-3 text-[18.5px] leading-relaxed">{T?.[two]?.o}</p></> : <p className="mt-5 flex items-start gap-3 text-[17.5px] leading-relaxed"><Icon name="lock" className="mt-1 h-5 w-5 shrink-0 text-gold" />{t("twoShut")}</p>}</div> : <p className="self-center text-[17px] opacity-70">{t("twoWait")}</p>}
        </section>
      </>}

      <section><h2 className={H}>{t("howT")}</h2><ol className="mt-7 grid gap-x-14 md:grid-cols-3">{(["1", "2", "3"] as const).map((k) => <li key={k} className={cn("border-t py-6 text-[17.5px] leading-relaxed", line)}><span className="mb-2 block font-display text-[2rem] leading-none text-gold">{k}</span>{t(`how.${k}`)}</li>)}</ol></section>
      <PackGate payment={payment} app={app} here={app ? "/hovapp/year-code" : "/matrix/year-code"} line={line} />
      <p className="max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("note")}</p>
    </div>
  );
}
