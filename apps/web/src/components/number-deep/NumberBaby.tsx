"use client";
// E92 (switch «numberBaby»): the number of a day of birth to come and up to five first names with the family name, one beside the other. Nothing is kept or sent.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { useDay } from "@/components/matrix-deep/bits";
import { GOLD_BTN, H2, INPUT, lineOf, Opening } from "@/components/mine/kit";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { babyName, firstOf } from "@/lib/number-deep";
import { letters, numberBond, numerology } from "@/lib/numerology";
import { escSheet, printSheet } from "@/lib/print-sheet";
import { track } from "@/lib/track";
import { BOND } from "./bits";

const MAX = 5, move = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, ok = (d: string) => /^20\d{2}-\d{2}-\d{2}$/.test(d);
export function NumberBaby({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberBaby"), id = useId(), locale = useLocale(), day = useDay(), line = lineOf(app), [family, setFamily] = useState(""), [due, setDue] = useState(""), [day0, setDay0] = useState(""), [names, setNames] = useState<string[]>(["", ""]), [show, setShow] = useState(false), [bad, setBad] = useState(false), [today, setToday] = useState("");
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const life = ok(day0) ? numerology(day0).lifePath : 0, list = useMemo(() => (show && ok(day0) ? names.map((n) => n.trim()).filter((n, i, a) => letters(n) && a.indexOf(n) === i).map((n) => { const q = babyName(n, family, day0); return { n, ...q, bond: numberBond(q.life, q.expression), f: firstOf(n) }; }) : []), [show, names, family, day0]);
  const go = (e: React.FormEvent) => { e.preventDefault(); if (!ok(due) || !names.some((n) => letters(n))) return setBad(true); setBad(false); setDay0(due); setShow(true); track("nbaby.made"); window.setTimeout(() => document.getElementById(`${id}r`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); };
  const print = () => { track("nbaby.print"); printSheet(`<h1>${escSheet(t("title"))}</h1><p class="d">${escSheet(day(day0))} · ${life}</p>${list.map((q) => `<div class="r"><h2>${escSheet(`${q.n} ${family}`.trim())} <b>${q.expression}</b></h2><p><i>${escSheet(t(`bond.${q.bond}`))}.</i> ${escSheet(x.say[`baby.${q.bond}`] ?? "")}</p><p>${escSheet(x.n[q.expression]?.gift ?? "")}</p><p>${escSheet(x.say[`first.${q.f.letter}`] ?? "")}</p></div>`).join("")}<p class="c">${escSheet(x.say["baby.close"] ?? "")}</p><p class="f">House of Venus · houseofvenus.pl</p>`, "@page{size:A4;margin:15mm}h1{font-weight:400;font-size:28px}.d{margin:4px 0 14px;font-size:15px}.r{border-top:1px solid #999;padding:12px 0;font-size:14px;line-height:1.5;break-inside:avoid}.r h2{font-weight:400;font-size:22px;display:flex;justify-content:space-between}.r b{font-weight:400;font-size:30px;line-height:1}.c{border-top:1px solid #999;padding-top:12px;font-size:15px;line-height:1.5}.f{margin-top:22px;text-align:center;font-size:11px}"); };
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening title={t("title")} lead={t("lead")} glow="#24405a" art={<Mobile n={life || 3} names={list.length ? list.map((q) => q.expression) : [6, 9, 1]} />}>
        <form onSubmit={go} noValidate className="mt-8 max-w-2xl">
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label htmlFor={`${id}d`} className="block text-[15px] text-white/75">{t("due")}</label><input id={`${id}d`} type="date" min="2000-01-01" max="2099-12-31" value={due} aria-invalid={bad && !ok(due)} onChange={(e) => { setDue(e.target.value); setBad(false); }} className={INPUT} /></div>
            <div><label htmlFor={`${id}f`} className="block text-[15px] text-white/75">{t("family")}</label><input id={`${id}f`} value={family} maxLength={40} autoComplete="off" onChange={(e) => setFamily(e.target.value)} className={INPUT} /></div>
            {names.map((n, i) => <div key={i}><label htmlFor={`${id}n${i}`} className="block text-[15px] text-white/75">{t("name", { n: i + 1 })}</label><input id={`${id}n${i}`} value={n} maxLength={40} autoComplete="off" aria-invalid={bad && i === 0 && !names.some((q) => letters(q))} onChange={(e) => { setNames((l) => l.map((q, k) => (k === i ? e.target.value : q))); setBad(false); }} className={INPUT} /></div>)}
          </div>
          {bad && <p role="alert" className="mt-4 text-[16px] text-[#F0A79A]">{t("bad")}</p>}
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="submit" className={GOLD_BTN}>{t("go")}</button>{names.length < MAX && <button type="button" onClick={() => setNames((l) => [...l, ""])} className="min-h-12 text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("more")}</button>}</div>
        </form>
      </Opening>
      {list.length > 0 && <div id={`${id}r`} className="scroll-mt-28 space-y-14">
        <section><div className="grid items-start gap-x-10 gap-y-4 sm:grid-cols-[auto_minmax(0,1fr)]"><p className="font-display text-[7rem] leading-[0.78] text-gold">{life}</p><div><h2 className={H2}>{t("dayT", { day: day(day0, { day: "numeric", month: "long" }) })}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{x.n[life]?.is}</p></div></div>
          <p className="mt-9 text-[16.5px] opacity-80">{t("near")}</p><div role="group" aria-label={t("near")} className="mt-3 grid grid-cols-7 gap-1.5 sm:max-w-2xl sm:gap-2.5">{[-3, -2, -1, 0, 1, 2, 3].map((k) => { const d = move(due, k), on = d === day0; return <button key={k} type="button" aria-pressed={on} onClick={() => setDay0(d)} className={cn("grid min-h-20 place-items-center rounded-2xl border py-2.5 transition-colors", on ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}><span className="text-[15px] opacity-75">{day(d, { day: "numeric", month: "numeric" })}</span><span className="font-display text-[1.7rem] leading-none">{numerology(d).lifePath}</span></button>; })}</div></section>
        <section><h2 className={H2}>{t("namesT")}</h2><ol className={cn("mt-7 border-b", line)}>{list.map((q) => (
          <li key={q.n} className={cn("grid gap-x-10 gap-y-5 border-t py-9 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]", line)}>
            <div><h3 className="font-display text-[clamp(2.2rem,5.4vw,3.4rem)] leading-[1] [overflow-wrap:anywhere]">{q.n}</h3>{family.trim() && <p className="mt-1.5 text-[17px] opacity-70">{family}</p>}<p className="mt-5 flex items-center gap-3"><span className="font-display text-[3rem] leading-none text-gold">{q.expression}</span><span className="flex items-center gap-2.5 text-[16.5px]"><span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: BOND[q.bond] === "#F6E3B8" ? "#C9A46A" : BOND[q.bond] }} />{t(`bond.${q.bond}`)}</span></p></div>
            <div className="space-y-4 text-[17.5px] leading-[1.65]"><p>{x.say[`baby.${q.bond}`]}</p><p><b className="font-medium">{t("whole", { n: q.expression })}</b> {x.n[q.expression]?.gift}</p>{x.say[`first.${q.f.letter}`] && <p><b className="font-medium">{t("letter", { c: q.f.letter.toLocaleUpperCase(locale) })}</b> {x.say[`first.${q.f.letter}`]}</p>}{family.trim() && q.first !== q.expression && <p className="opacity-80"><b className="font-medium">{t("alone", { n: q.first })}</b> {x.n[q.first]?.light}</p>}</div>
          </li>))}</ol>
          <p className="mt-10 max-w-3xl font-display text-[clamp(1.5rem,3.2vw,2.1rem)] leading-snug">{x.say["baby.close"]}</p><button type="button" onClick={print} className={cn(GOLD_BTN, "mt-7")}>{t("print")}</button></section>
      </div>}
      {today && <p className="max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("here")}</p>}
    </div>
  );
}
/** A mobile over a cradle: the number of the day in the moon, those of the names on their threads. */
function Mobile({ n, names }: { n: number; names: number[] }) {
  const xs = names.length === 1 ? [200] : names.map((_, i) => 62 + (i * 276) / (names.length - 1));
  return <svg viewBox="0 0 400 380" aria-hidden className="mx-auto w-full max-w-[380px]"><g fill="none" stroke="#C9A46A" strokeLinecap="round"><path d="M200 0V40" strokeWidth="1.5" /><path d="M56 122Q200 -44 344 122" strokeWidth="3" /></g>
    <g className="hov-hang" style={{ transformOrigin: "200px 40px" }}><path d="M200 40V96" stroke="#C9A46A" strokeOpacity=".6" /><circle cx="200" cy="146" r="50" fill="#F1E4C8" /><circle cx="182" cy="130" r="8" fill="#dccba6" /><circle cx="224" cy="168" r="11" fill="#dccba6" /><circle cx="218" cy="122" r="5" fill="#dccba6" /><text x="200" y="166" textAnchor="middle" fontSize="58" fill="#1b2a40" className="font-display">{n}</text></g>
    {xs.map((x, i) => { const top = 122 - 2 * 83 * (1 - ((x - 200) / 144) ** 2) * 0.5, y = 238 + (i % 2) * 56; return <g key={i} className="hov-hang" style={{ transformOrigin: `${x}px ${top}px`, animationDelay: `${-1.3 * (i + 1)}s` }}><path d={`M${x} ${top}V${y - 30}`} stroke="#C9A46A" strokeOpacity=".55" /><path transform={`translate(${x} ${y})`} d="M0 -36 9.5 -12.5 34.5 -11 15 5 21.5 29.5 0 16 -21.5 29.5 -15 5 -34.5 -11 -9.5 -12.5Z" fill="#C9A46A" stroke="#C9A46A" strokeWidth="8" strokeLinejoin="round" /><text x={x} y={y + 11} textAnchor="middle" fontSize="28" fill="#1A0A14" className="font-display">{names[i]}</text></g>; })}
  </svg>;
}
