"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useDay } from "@/components/matrix-deep/bits";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { chief, firstOf, type Step, talkPairs, twoSchools } from "@/lib/number-deep";
import { ageOn, LETTER, letters, numberBond, reduce } from "@/lib/numerology";
import { escSheet, printSheet } from "@/lib/print-sheet";
import { track } from "@/lib/track";
import { BOND, fill, low, Path, usePlace, Web } from "./bits";
import type { NumProps } from "./NumberChart";

const LEAD = "mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85", BODY = "text-[17.5px] leading-[1.65]";
const FIELD: Record<Step["k"], string> = { life: "is", expression: "make", soul: "soul", mask: "mask", birthday: "gift", year: "year", maturity: "" };
const textOf = (x: NumProps["x"], s: Step) => (s.k === "maturity" ? x.say[`mat.${s.n}.is`] : x.n[s.n]?.[FIELD[s.k]]) ?? "";
/** The parts that need a name say so and open the field. */
function NoName({ ask, app }: { ask: () => void; app?: boolean }) { const t = useTranslations("NumberChart"); return <div className={cn("mt-9 rounded-[24px] border p-6 sm:p-9", lineOf(app))}><p className="font-display text-[clamp(1.5rem,3.4vw,2rem)] leading-snug">{t("needName")}</p><button type="button" onClick={ask} className={cn(GOLD_BTN, "mt-6")}>{t("addName")}</button></div>; }

/** E81: all on one page, to read or print. */
export function PagePart({ x, steps, date, name, now, app, ask }: NumProps) {
  const t = useTranslations("NumberChart"), place = usePlace(), day = useDay(), c = chief(steps), boss = c.t > 1 ? fill(x.say["chief.many"]!, c) : fill(x.say["chief.life"]!, c), l = letters(name), have = new Map<number, number>();
  for (const ch of l) { const v = LETTER[ch]; if (v) have.set(v, (have.get(v) ?? 0) + 1); }
  const gone = l ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !have.has(n)) : [], tasks = [...new Set(steps.map((s) => s.debt).filter(Boolean))] as number[], year = now.getFullYear();
  const print = () => { track("nchart.print"); printSheet(`<h1>${escSheet(name || t("yours"))}</h1><p class="d">${escSheet(day(date))}</p><div class="g">${steps.map((s) => `<div><p class="k">${escSheet(place(s.k))}${s.k === "year" ? ` ${year}` : ""}</p><p class="n">${s.n}</p><p>${escSheet(textOf(x, s))}</p></div>`).join("")}</div><p class="b">${escSheet(boss)}</p>${gone.length ? `<h2>${escSheet(t("gone"))}</h2>${gone.map((n) => `<p class="m"><b>${n}</b> ${escSheet(x.lack[`m${n}`] ?? "")}</p>`).join("")}` : ""}<p class="f">House of Venus · houseofvenus.pl</p>`, "@page{size:A4;margin:13mm}h1{font-size:30px;font-weight:400}.d{margin-top:2px;font-size:14px}.g{display:grid;grid-template-columns:1fr 1fr;gap:0 26px;margin-top:16px}.g>div{border-top:1px solid #999;padding:9px 0 12px;break-inside:avoid;font-size:13px;line-height:1.45;position:relative;padding-right:58px}.k{font-size:14px;font-style:italic}.n{position:absolute;right:0;top:4px;font-size:40px;line-height:1}.b{margin-top:8px;border-top:1px solid #999;padding-top:10px;font-size:15px;line-height:1.5}h2{font-size:17px;font-weight:400;margin-top:14px}.m{font-size:12.5px;line-height:1.45;margin-top:4px}.f{margin-top:18px;text-align:center;font-size:11px}"); };
  return (
    <section>
      <div className="rounded-[26px] bg-[#FAF4E8] p-6 text-[#2A1A20] shadow-[0_40px_80px_-60px_rgba(0,0,0,.7)] sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-[#2A1A20]/25 pb-6"><h2 className="min-w-0 font-display text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.02] [overflow-wrap:anywhere]">{name || t("yours")}</h2><p className="text-[16.5px]">{day(date)}</p></div>
        <dl className="grid gap-x-10 md:grid-cols-2">{steps.map((s) => <div key={s.k} className="grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_1fr] gap-x-6 border-b border-[#2A1A20]/15 py-6 md:last:odd:col-span-2"><dt className="text-[16.5px] text-[#8a5a2c]">{place(s.k)}{s.k === "year" ? ` ${year}` : ""}</dt><dd className="contents"><span className="row-span-2 font-display text-[4rem] leading-[0.8]">{s.n}</span><span className="mt-2 block max-w-xl text-[17px] leading-relaxed">{textOf(x, s)}</span></dd></div>)}</dl>
        <p className="mt-8 font-display text-[clamp(1.4rem,3vw,1.9rem)] leading-snug">{boss}</p>
        {l && <div className="mt-9 border-t border-[#2A1A20]/15 pt-7"><h3 className="text-[16.5px] text-[#8a5a2c]">{t("inName")}</h3><ul className="mt-4 grid max-w-xl grid-cols-9 items-end gap-1.5 sm:gap-3">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => { const q = have.get(n) ?? 0; return <li key={n} className="text-center"><span className="sr-only">{t("times", { n: q })}</span><span aria-hidden className={cn("mx-auto block w-full rounded-t-[5px]", q ? "bg-[#C9A46A]" : "border-b-2 border-dashed border-[#2A1A20]/40")} style={{ height: `${q ? 12 + Math.min(q, 6) * 14 : 4}px` }} /><span className={cn("mt-2 block font-display text-[1.6rem] leading-none", !q && "opacity-40")}>{n}</span></li>; })}</ul>
          {gone.length > 0 && <><h3 className="mt-8 text-[16.5px] text-[#8a5a2c]">{t("gone")}</h3><ul className="mt-3 grid gap-x-10 gap-y-4 md:grid-cols-2">{gone.map((n) => <li key={n} className="grid grid-cols-[34px_minmax(0,1fr)] text-[17px] leading-relaxed"><span className="font-display text-[1.6rem] leading-none">{n}</span>{x.lack[`m${n}`]}</li>)}</ul></>}</div>}
        {tasks.length > 0 && <p className="mt-8 border-t border-[#2A1A20]/15 pt-6 text-[17px] leading-relaxed">{t("hasTask", { list: tasks.join(", ") })}</p>}
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" onClick={print} className={GOLD_BTN}>{t("print")}</button>{!name && <button type="button" onClick={ask} className="min-h-12 text-[17px] underline underline-offset-[6px] hover:text-gold">{t("addName")}</button>}</div>
    </section>
  );
}

/** E83: the sum in front of her, one passage at a time. */
export function StepsPart({ steps, app }: NumProps) {
  const t = useTranslations("NumberChart"), place = usePlace(), line = lineOf(app);
  return (
    <section>
      <h2 className={H2}>{t("stepsT")}</h2><p className={LEAD}>{t("stepsX")}</p>
      <ol className={cn("mt-9 border-b", line)}>{steps.map((s) => (
        <li key={s.k} className={cn("grid gap-x-9 gap-y-4 border-t py-8 md:grid-cols-[96px_minmax(0,1fr)]", line)}>
          <p className="font-display text-[4.4rem] leading-[0.8] text-gold">{s.n}</p>
          <div className="min-w-0"><h3 className="font-display text-[1.7rem] leading-tight">{place(s.k)}</h3><p className="mt-1.5 text-[16.5px] leading-relaxed opacity-80">{t(`how.${s.k}`)}</p>
            {s.letters && <div aria-hidden className="mt-4 flex flex-wrap gap-1.5">{s.letters.map((c, i) => <span key={i} className={cn("grid w-9 place-items-center rounded-lg border py-1.5 leading-none", line, !c.on && "opacity-30")}><span className="text-[17px] uppercase">{c.c}</span><span className="mt-1.5 text-[15px] text-gold tabular-nums">{c.v}</span></span>)}</div>}
            {s.parts.length > 0 && <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[18px]">{s.parts.map((p, i) => <li key={i}><span className="mr-2 text-[15.5px] opacity-65">{t(s.k === "maturity" ? `of.m${i}` as "of.m0" : `of.d${i}` as "of.d0")}</span><Path p={p} /></li>)}</ul>}
            <p className="mt-4 text-[20px] leading-relaxed"><span className="mr-2 tabular-nums opacity-80">{s.letters ? s.letters.filter((c) => c.on).map((c) => c.v).join(" + ") : s.parts.map((p) => p.at(-1)).join(" + ")}{(s.letters || s.parts.length > 0) && " ="}</span><Path p={s.sum} /></p>
            {(s.n === 11 || s.n === 22 || s.n === 33) && <p className="mt-2 text-[16px] opacity-75">{t("stops", { n: s.n })}</p>}
          </div></li>))}</ol>
      <p className="mt-7 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("table")}</p>
      <div aria-hidden className="mt-4 grid max-w-md grid-cols-9 gap-1 text-center text-[16px]">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} className="font-display text-[1.5rem] text-gold">{n}</span>)}{"abcdefghijklmnopqrstuvwxyz".split("").map((c) => <span key={c} className="uppercase opacity-80">{c}</span>)}</div>
    </section>
  );
}

/** E82: who helps whom, who quarrels, who commands. */
export function TalkPart({ x, steps, app }: NumProps) {
  const t = useTranslations("NumberChart"), place = usePlace(), line = lineOf(app), [on, setOn] = useState(""), pairs = talkPairs(steps), c = chief(steps), said = (p: (typeof pairs)[number]) => { const k = numberBond(p.x, p.y), s = x.say[`talk.${k}`] ?? ""; return { k, s: fill(s, { a: place(p.a), b: low(place(p.b)), x: p.x, y: p.y, n: p.x === p.y ? p.x : `${p.x}/${p.y}` }), extra: x.pairs[[reduce(p.x, false), reduce(p.y, false)].sort((a, b) => a - b).join("-")] ?? "" }; };
  return (
    <section>
      <h2 className={H2}>{t("talkT")}</h2><p className={LEAD}>{t("talkX")}</p>
      <div className="mt-9 grid items-start gap-x-12 gap-y-9 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="rounded-[26px] bg-[#17101c] p-5 text-[#F3E9DD] sm:p-7 xl:sticky xl:top-28"><div className="mx-auto max-w-[360px]"><Web steps={steps} on={on} label={place} /></div><ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15.5px] text-white/80">{(["friends", "same", "challenge", "neutral"] as const).map((k) => <li key={k} className="flex items-center gap-2.5"><svg aria-hidden width="28" height="4"><line x1="2" y1="2" x2="26" y2="2" stroke={BOND[k]} strokeWidth="3" strokeLinecap="round" strokeDasharray={k === "challenge" ? "2 6" : undefined} /></svg>{t(`bond.${k}`)}</li>)}</ul></div>
        <div className="min-w-0"><p className="font-display text-[clamp(1.5rem,3.2vw,2rem)] leading-snug">{fill(x.say[c.t > 1 ? "chief.many" : "chief.life"]!, c)}</p>
          <ul className={cn("mt-7 border-b", line)}>{pairs.map((p) => { const id = `${p.a}-${p.b}`, s = said(p); return <li key={id} onMouseEnter={() => setOn(id)} onMouseLeave={() => setOn("")} className={cn("border-t py-6", line)}><h3 className="flex flex-wrap items-baseline gap-x-3 font-display text-[1.35rem] leading-tight"><span style={{ background: BOND[s.k] }} className="h-2.5 w-2.5 shrink-0 self-center rounded-full" />{place(p.a)} {p.x} <span className="opacity-50">·</span> {low(place(p.b))} {p.y}</h3><p className={cn(BODY, "mt-2")}>{s.s}</p>{s.extra && <p className={cn(BODY, "mt-1.5 opacity-80")}>{s.extra}</p>}</li>; })}</ul></div>
      </div>
    </section>
  );
}

/** E84: the number that comes with the years. */
export function AgePart({ x, steps, date, now, app, ask, name }: NumProps) {
  const t = useTranslations("NumberChart"), m = steps.find((s) => s.k === "maturity"), line = lineOf(app), a = ageOn(date, now), phase = a < 33 ? "early" : a < 48 ? "near" : "full", at = Math.min(100, Math.max(0, ((a - 15) / 60) * 100));
  return (
    <section>
      <h2 className={H2}>{t("ageT")}</h2><p className={LEAD}>{t("ageX")}</p>
      {!m || !name ? <NoName ask={ask} app={app} /> : <>
        <div className="mt-9 rounded-[26px] bg-[radial-gradient(110%_120%_at_90%_0%,#4a2f1c_0%,#1a1016_62%)] p-6 text-[#F3E9DD] sm:p-10"><div className="grid items-start gap-x-10 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)]"><p className="font-display text-[clamp(6rem,17vw,9.5rem)] leading-[0.78] text-[#E8CB8F]">{m.n}</p><div><p className="font-display text-[clamp(1.5rem,3.4vw,2.1rem)] leading-snug">{x.say[`mat.${m.n}.is`]}</p><p className="mt-4 text-[17.5px] leading-relaxed text-white/80">{x.say[`mat.${m.n}.how`]}</p></div></div>
          <div className="mt-11"><div className="relative h-[3px] rounded-full bg-[linear-gradient(90deg,rgba(232,203,143,.15),#E8CB8F)]"><span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#1a1016] bg-[#F6E3B8]" style={{ left: `${at}%` }} /></div><div aria-hidden className="mt-4 flex justify-between text-[15.5px] text-white/65"><span>15</span><span>30</span><span>45</span><span>60</span><span>75</span></div></div>
          <p className="mt-6 max-w-2xl text-[17.5px] leading-relaxed">{x.say[`phase.${phase}`]}</p></div>
        <p className={cn("mt-7 border-t pt-6", line, BODY)}>{t("ageHow", { a: m.parts[0]![0]!, b: m.parts[1]![0]!, s: m.sum[0]!, n: m.n })}</p></>}
    </section>
  );
}

/** E85 and E86: the four tasks and the master numbers, only when they are really there. */
export function TasksPart({ x, steps, app }: NumProps) {
  const t = useTranslations("NumberChart"), place = usePlace(), line = lineOf(app), debts = [...new Set(steps.map((s) => s.debt).filter(Boolean))] as number[], masters = [...new Set(steps.map((s) => s.n).filter((n) => n > 9))], where = (f: (s: Step) => boolean) => steps.filter(f).map((s) => low(place(s.k))).join(", ");
  return (
    <section>
      <h2 className={H2}>{t("debtT")}</h2><p className={LEAD}>{t("debtX")}</p>
      {!debts.length ? <p className={cn("mt-8 border-y py-7", line, BODY)}>{x.say["debt.none"]}</p> : debts.map((d) => <article key={d} className="mt-9 grid gap-x-10 gap-y-5 rounded-[26px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:grid-cols-[auto_minmax(0,1fr)] sm:p-10"><p className="font-display text-[6rem] leading-[0.78] text-[#9c4a3c]">{d}</p><div><p className="text-[16px] text-[#8a5a2c]">{t("foundIn", { where: where((s) => s.debt === d) })}</p>{(["what", "sign", "task"] as const).map((k) => <p key={k} className={cn(BODY, "mt-3", k === "what" && "font-display text-[1.6rem] leading-snug")}>{x.say[`debt.${d}.${k}`]}</p>)}<p className="mt-5 border-t border-[#2A1A20]/20 pt-5 text-[17.5px] leading-relaxed font-medium">{x.say[`debt.${d}.step`]}</p></div></article>)}
      <h2 className={cn(H2, "mt-16")}>{t("masterT")}</h2><p className={LEAD}>{t("masterX")}</p>
      {!masters.length ? <p className={cn("mt-8 border-y py-7", line, BODY)}>{x.say["master.none"]}</p> : masters.map((n) => <article key={n} className={cn("mt-9 border-t pt-8", line)}><div className="flex flex-wrap items-baseline gap-x-5 gap-y-5"><p className="font-display text-[5rem] leading-[0.8] text-gold">{n}</p><p className="text-[16px] opacity-80">{t("foundIn", { where: where((s) => s.n === n) })}</p></div><dl className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-2">{(["true", "not", "day", "sha"] as const).map((k) => <div key={k}><dt className="font-display text-[1.35rem]">{t(`master.${k}`)}</dt><dd className={cn(BODY, "mt-1.5")}>{x.say[`master.${n}.${k}`]}</dd></div>)}</dl></article>)}
    </section>
  );
}

/** E89: how she begins (first letter) and her first instinct (first vowel). */
export function NamePart({ x, name, app, ask }: NumProps) {
  const t = useTranslations("NumberChart"), locale = useLocale(), f = firstOf(name);
  return (
    <section>
      <h2 className={H2}>{t("nameT")}</h2><p className={LEAD}>{t("nameX")}</p>
      {!name ? <NoName ask={ask} app={app} /> : <div className="mt-9 grid gap-5 md:grid-cols-2">{([["first", f.letter, "#201a33"], ["vow", f.vowel, "#3b1a26"]] as const).filter((q) => q[1]).map(([k, c, bg]) => <article key={k} style={{ background: bg }} className="relative overflow-hidden rounded-[26px] p-7 text-[#F3E9DD] sm:p-9"><p aria-hidden className="pointer-events-none absolute -top-6 right-3 font-display text-[13rem] leading-none text-white/[0.07] select-none">{c.toLocaleUpperCase(locale)}</p><p className="font-display text-[5.6rem] leading-[0.8] text-[#E8CB8F]">{c.toLocaleUpperCase(locale)}</p><h3 className="mt-6 text-[16.5px] text-white/75">{t(k)}</h3><p className="mt-2 text-[18.5px] leading-[1.6]">{x.say[`${k}.${c}`]}</p></article>)}</div>}
    </section>
  );
}

/** E98: the same name in two old tables. */
export function SchoolsPart({ x, name, app, ask }: NumProps) {
  const t = useTranslations("NumberChart"), line = lineOf(app); if (!name) return <section><h2 className={H2}>{t("schoolsT")}</h2><p className={LEAD}>{t("schoolsX")}</p><NoName ask={ask} app={app} /></section>;
  const s = twoSchools(name), a = s.p.at(-1)!, b = s.c.at(-1)!;
  return (
    <section>
      <h2 className={H2}>{t("schoolsT")}</h2><p className={LEAD}>{t("schoolsX")}</p>
      <div className="mt-8 sm:hidden"><div className="flex flex-wrap gap-2">{s.rows.map((r, i) => <span key={i} className={cn("grid w-11 justify-items-center rounded-xl border py-2.5 tabular-nums", line)}><b className="font-display text-[1.5rem] leading-none font-normal uppercase">{r.c}</b><span className="mt-2 text-[17px]">{r.p}</span><span className="text-[17px] text-gold">{r.h}</span></span>)}</div><p className="mt-5 text-[17px]">{t("school.p")}: <Path p={s.p} /></p><p className="mt-1.5 text-[17px] text-gold">{t("school.h")}: <Path p={s.c} /></p></div>
      <div className={cn("mt-9 hidden overflow-x-auto rounded-[22px] border sm:block", line)}><table className="w-full border-collapse text-center"><thead><tr><th className="w-0 p-4" />{s.rows.map((r, i) => <th key={i} scope="col" className="min-w-10 px-1 pt-5 pb-2 font-display text-[1.6rem] leading-none font-normal uppercase">{r.c}</th>)}<th className="p-4" /></tr></thead><tbody>{([["p", s.p], ["h", s.c]] as const).map(([k, p]) => <tr key={k} className={cn("border-t", line)}><th scope="row" className="px-5 py-4 text-left text-[16.5px] font-normal whitespace-nowrap">{t(`school.${k}`)}</th>{s.rows.map((r, i) => <td key={i} className="px-1 py-4 text-[18px] tabular-nums opacity-85">{r[k]}</td>)}<td className="px-5 py-4 text-right text-[20px]"><Path p={p} /></td></tr>)}</tbody></table></div>
      <p className="mt-9 max-w-3xl font-display text-[clamp(1.5rem,3.2vw,2rem)] leading-snug">{a === b ? fill(x.say["sys.same"]!, { n: a }) : fill(x.say["sys.diff"]!, { a, b })}</p>
      <div className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2">{([["p", a, "make"], ["h", b, "mask"]] as const).map(([k, n, f]) => <div key={k} className={cn("border-t pt-6", line)}><h3 className="flex items-baseline gap-4 font-display text-[1.5rem] leading-tight"><span className="text-[3rem] leading-none text-gold">{n}</span>{t(`school.${k}`)}</h3><p className={cn(BODY, "mt-3")}>{x.n[n]?.[f]}</p></div>)}</div>
      {s.compound && x.say[`cmp.${s.compound}`] && <p className={cn("mt-9 border-t pt-7", line, BODY)}>{t("compound", { n: s.compound, x: x.say[`cmp.${s.compound}`]! })}</p>}
      <p className="mt-6 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("schoolsNote")}</p>
    </section>
  );
}

/** E95 and E96: the number of work, and money seen from three sides. */
export function WorkPart({ x, steps, app }: NumProps) {
  const t = useTranslations("NumberChart"), place = usePlace(), line = lineOf(app), of = (k: Step["k"]) => steps.find((s) => s.k === k), life = of("life")!, w = of("expression") ?? life, cash = [["spend", of("soul") ?? of("birthday")!], ["save", life], ["raise", w]] as const;
  return (
    <section>
      <h2 className={H2}>{t("workT")}</h2><p className={LEAD}>{t("workX", { from: low(place(w.k)) })}</p>
      <div className="mt-9 grid items-start gap-x-12 gap-y-7 rounded-[26px] bg-[radial-gradient(110%_120%_at_90%_0%,#16423d_0%,#0f1718_62%)] p-6 text-[#F3E9DD] sm:grid-cols-[auto_minmax(0,1fr)] sm:p-10"><p className="font-display text-[clamp(6rem,15vw,8.5rem)] leading-[0.78] text-[#E8CB8F]">{w.n}</p><dl className="min-w-0">{(["role", "pace", "group"] as const).map((k, i) => <div key={k} className={cn("py-5", i === 0 ? "pt-0" : "border-t border-white/15")}><dt className="text-[16px] text-white/70">{t(`work.${k}`)}</dt><dd className="mt-1 font-display text-[clamp(1.25rem,2.6vw,1.6rem)] leading-snug">{x.say[`work.${w.n}.${k}`]}</dd></div>)}</dl></div>
      <h2 className={cn(H2, "mt-16")}>{t("cashT")}</h2><p className={LEAD}>{t("cashX")}</p>
      <ul className={cn("mt-8 border-b", line)}>{cash.map(([k, s]) => <li key={k} className={cn("grid gap-x-9 gap-y-3 border-t py-7 md:grid-cols-[96px_minmax(0,1fr)]", line)}><p className="font-display text-[3.8rem] leading-[0.8] text-gold">{s.n}</p><div><h3 className="font-display text-[1.6rem] leading-tight">{t(`cash.${k}`)}</h3><p className="mt-1 text-[15.5px] opacity-70">{place(s.k)}</p><p className={cn(BODY, "mt-2.5")}>{x.say[`cash.${s.n}.${k}`]}</p></div></li>)}</ul>
      <p className="mt-6 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("cashNote")}</p>
    </section>
  );
}
