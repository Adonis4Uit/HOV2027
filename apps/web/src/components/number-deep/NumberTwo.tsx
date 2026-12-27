"use client";
// F46 (switch «numberTwo»): two people, twelve months: when they are in tune and when each needs room. Names and dates stay in the browser.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { useDay } from "@/components/matrix-deep/bits";
import { GOLD_BTN, H2, INPUT, lineOf, Opening } from "@/components/mine/kit";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { lifeOf, type Tune, twoMonths } from "@/lib/number-more";
import { track } from "@/lib/track";

const ok = (d: string) => /^(19|20)\d{2}-\d{2}-\d{2}$/.test(d), TINT: Record<Tune, string> = { same: "#C9A46A", friends: "#D98C6A", neutral: "#9A929C", challenge: "#C4526A", space: "#6F8FB8" }, RANK: Record<Tune, number> = { same: 4, friends: 3, neutral: 2, space: 1, challenge: 0 };
type F = { a: string; b: string; na: string; nb: string };
export function NumberTwo({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberTwo"), day = useDay(), birth = useBirth(), line = lineOf(app), [f, setF] = useState<F>({ a: "", b: "", na: "", nb: "" }), [p, setP] = useState<F | null>(null), [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  useEffect(() => { if (birth.ready && ok(birth.date)) setF((v) => (v.a ? v : { ...v, a: birth.date })); }, [birth.ready, birth.date]);
  const ms = useMemo(() => (p && now ? twoMonths(p.a, p.b, now) : []), [p, now]), na = p?.na.trim() || t("you"), nb = p?.nb.trim() || t("other"), month = (d: Date) => day(d, { month: "long", year: "numeric" });
  const top = ms.length ? [...ms].sort((q, z) => RANK[z.tune] - RANK[q.tune] || +q.d - +z.d)[0]! : null, low = ms.length ? [...ms].sort((q, z) => RANK[q.tune] - RANK[z.tune] || +q.d - +z.d)[0]! : null, pair = p ? [lifeOf(p.a), lifeOf(p.b)].sort((q, z) => q - z).join("-") : "";
  const field = (k: "a" | "b") => <fieldset className="min-w-0 space-y-4"><legend className="font-display text-[1.35rem]">{t(k === "a" ? "you" : "other")}</legend><label className="block text-[15px] text-white/75">{t("name")}<input maxLength={30} autoComplete="off" value={f[`n${k}`]} onChange={(e) => setF({ ...f, [`n${k}`]: e.target.value })} className={INPUT} /></label><label className="block text-[15px] text-white/75">{t("date")}<input type="date" required min="1900-01-01" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={INPUT} /></label></fieldset>;
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening pic="two" title={t("title")} lead={t("lead")} glow="#4a1c34">
        <form className="mt-8 max-w-3xl" onSubmit={(e) => { e.preventDefault(); if (!ok(f.a) || !ok(f.b)) return; setP({ ...f }); track("ntwo.go"); }}><div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">{field("a")}{field("b")}</div><button type="submit" className={cn(GOLD_BTN, "mt-8")}>{t(p ? "again" : "go")}<Icon name="arrow" className="h-4 w-4" /></button></form>
      </Opening>
      {p && top && low && <div key={`${p.a}${p.b}`} aria-live="polite" className="hov-two-in space-y-14">
        <section><h2 className="max-w-4xl font-display text-[clamp(2rem,5vw,3.4rem)] leading-[1.05] text-balance [overflow-wrap:anywhere]">{t("pair", { a: na, b: nb })}</h2><p className="mt-5 max-w-2xl text-[18px] leading-relaxed">{x.pairs[pair]}</p>
          <div aria-hidden className="mt-9 grid grid-cols-12 gap-1 sm:gap-2">{ms.map((m) => <span key={+m.d} className="min-w-0 text-center"><span className="block rounded-t-md" style={{ height: 14 + RANK[m.tune] * 18, background: TINT[m.tune], marginTop: (4 - RANK[m.tune]) * 18 }} /><span className="mt-2 block text-[13px] sm:text-[15px]">{day(m.d, { month: "narrow" })}</span></span>)}</div>
          <dl className="mt-8 grid gap-x-14 gap-y-5 sm:grid-cols-2"><div className={cn("border-t pt-5", line)}><dt className="text-[16px] opacity-75">{t("best")}</dt><dd className="mt-1 font-display text-[1.7rem] leading-tight first-letter:uppercase">{month(top.d)}</dd></div>{RANK[low.tune] < 2 && <div className={cn("border-t pt-5", line)}><dt className="text-[16px] opacity-75">{t("room")}</dt><dd className="mt-1 font-display text-[1.7rem] leading-tight first-letter:uppercase">{month(low.d)}</dd></div>}</dl></section>
        <section><h2 className={H2}>{t("monthsT")}</h2><ol className="mt-8 grid gap-x-14 md:grid-cols-2">{ms.map((m, i) => <li key={+m.d} className={cn("border-t py-6", line)}><div className="flex items-baseline justify-between gap-5"><h3 className="font-display text-[1.45rem] leading-tight first-letter:uppercase">{month(m.d)}</h3><p className="shrink-0 font-display text-[1.45rem] leading-none tabular-nums" aria-hidden>{m.a}<span className="mx-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: TINT[m.tune] }} />{m.b}</p></div><p className="mt-1.5 text-[16px] text-gold">{t(`tune.${m.tune}`)}</p><p className="mt-2.5 text-[17px] leading-relaxed [overflow-wrap:anywhere]">{m.a === m.b ? `${t("both")} ${x.say[`two.${m.a}`]}.` : `${na}: ${x.say[`two.${m.a}`]}. ${nb}: ${x.say[`two.${m.b}`]}.`}</p>{ms.findIndex((q) => q.tune === m.tune) === i && <p className="mt-2 text-[17px] leading-relaxed opacity-80">{x.say[`tune.${m.tune}`]}</p>}</li>)}</ol>
          <p className="mt-7 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("note")}</p></section>
      </div>}
    </div>
  );
}
