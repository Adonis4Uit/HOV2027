"use client";
// E70: two dates of birth and the day they met: the energy of the two, year by year. Nothing is kept or sent.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { together } from "@/lib/matrix-deep";
import { track } from "@/lib/track";
import { DoorCard, useArc, useDay } from "./bits";
import type { PartProps } from "./parts";

const ok = (d: string) => /^(19|20)\d{2}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
export function CouplePart({ x, date, now, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), day = useDay(), line = lineOf(app), strip = useRef<HTMLOListElement>(null), today = now.toISOString().slice(0, 10), [b, setB] = useState(""), [met, setMet] = useState(""), [bad, setBad] = useState(false), [r, setR] = useState<ReturnType<typeof together> | null>(null), [y, setY] = useState(0);
  const go = (e: React.FormEvent) => { e.preventDefault(); if (!ok(b) || !ok(met) || met > today || met <= b || met <= date) return setBad(true); setBad(false); setR(together(date, b, met, now)); setY(now.getFullYear()); track("mdeep.two"); };
  useEffect(() => { if (r) strip.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [r]);
  const inp = cn("mt-2 block h-14 w-full rounded-xl border bg-transparent px-4 text-[17px] outline-none focus:border-gold", line, app && "[color-scheme:dark]"), one = r?.years.find((q) => q.y === y), seen = r ? r.years.filter((q) => q.n === one?.n && q.y !== y).map((q) => q.y) : [];
  return (
    <section>
      <h2 className={H2}>{t("coupleT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("coupleX")}</p>
      <form onSubmit={go} noValidate className="mt-8 grid max-w-3xl items-end gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="block text-[15.5px]">{t("coupleB")}<input type="date" min="1900-01-01" max={today} value={b} onChange={(e) => setB(e.target.value)} className={inp} /></label><label className="block text-[15.5px]">{t("coupleM")}<input type="date" min="1920-01-01" max={today} value={met} onChange={(e) => setMet(e.target.value)} className={inp} /></label><button type="submit" className={GOLD_BTN}>{t("coupleGo")}</button>
      </form>
      {bad && <p role="alert" className="mt-4 text-[16px] text-red-700 dark:text-red-300">{t("coupleBad")}</p>}
      {r && one && <div className="mt-11">
        <p className="flex items-center gap-5"><DoorCard n={r.own} app={app} sizes="70px" className="w-[62px] shrink-0" /><span className="min-w-0"><span className="block font-display text-[clamp(1.4rem,3vw,1.8rem)] leading-snug">{t("coupleOwn", { day: day(met), name: arc.name(r.own) })}</span><span className="mt-1 block text-[16.5px] leading-relaxed opacity-80">{x.arc[r.own]!.cy}</span></span></p>
        <ol ref={strip} className="-mx-5 mt-9 flex items-end gap-3 overflow-x-auto px-5 pt-3 pb-3 lg:mx-0 lg:px-0">{r.years.map((q) => { const on = q.y === y, cur = q.y === now.getFullYear(); return <li key={q.y} className="shrink-0"><button type="button" aria-pressed={on} aria-label={`${q.y}: ${arc.name(q.n)}`} onClick={() => setY(q.y)} className={cn("block w-[78px] text-center transition", on ? "-translate-y-2" : q.y > now.getFullYear() ? "opacity-45 hover:opacity-90" : "opacity-70 hover:opacity-100")}><DoorCard n={q.n} app sizes="80px" className={cn(on && "rounded-[8px] ring-2 ring-gold")} /><span className={cn("mt-2 block text-[16px]", on && "text-gold", cur && "underline underline-offset-4")}>{q.y}</span></button></li>; })}</ol>
        <div key={y} className="hov-two-in mt-6 rounded-[26px] bg-[#2a1026] p-6 text-[#F3E9DD] sm:p-10"><p className="text-[16.5px] text-[#E8CB8F]">{t("coupleYear", { y, n: y - Number(met.slice(0, 4)) })}</p><h3 className="mt-1 font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-tight"><CardName t={arc.name(one.n)} /></h3><p className="mt-4 max-w-3xl text-[18.5px] leading-relaxed">{x.arc[one.n]!.cy}</p><p className="mt-5 max-w-3xl text-[16.5px] leading-relaxed text-white/75">{t("coupleSum", { a: arc.name(one.a), b: arc.name(one.b) })}{seen.length > 0 && ` ${t("coupleBack", { list: seen.join(", ") })}`}</p></div>
        <p className="mt-6 text-[15.5px] opacity-70">{t("coupleKeep")}</p>
      </div>}
    </section>
  );
}
