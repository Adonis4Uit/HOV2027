"use client";
// E94 (switch «numberFamily»): the numbers of up to six people of the same home: who shares one, which nobody has, how each two get on. Same people as «The Matrix of the family».
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, INPUT, lineOf, Opening } from "@/components/mine/kit";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { FAMILY_MAX, FAMILY_TONES, loadFamily, okPersonDate, type Person, saveFamily } from "@/lib/family-people";
import { numberBond, numerology, reduce } from "@/lib/numerology";
import { track } from "@/lib/track";
import { BOND } from "./bits";

const NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export function NumberFamily({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberFamily"), id = useId(), birth = useBirth(), line = lineOf(app), [list, setList] = useState<Person[] | null>(null), [name, setName] = useState(""), [date, setDate] = useState(""), [bad, setBad] = useState(false), [pick, setPick] = useState<number | null>(null), [two, setTwo] = useState<string | null>(null);
  useEffect(() => { if (list) return; const l = loadFamily(); if (l.length) setList(l); else if (birth.ready) setList(okPersonDate(birth.date) ? [{ id: "me", name: "", date: birth.date }] : []); }, [birth.ready, birth.date, list]);
  const put = (l: Person[]) => { setList(l); saveFamily(l); setTwo(null); }, say = (p: Person) => p.name || (p.id === "me" ? t("you") : `${p.date.slice(8)}.${p.date.slice(5, 7)}`);
  const add = (e: React.FormEvent) => { e.preventDefault(); if (!okPersonDate(date)) return setBad(true); put([...(list ?? []), { id: `p${Date.now().toString(36)}`, name: name.trim().slice(0, 24), date }]); setName(""); setDate(""); setBad(false); track("nfam.add"); };
  const people = (list ?? []).map((p, i) => { const q = numerology(p.date); return { p, i, life: q.lifePath, base: reduce(q.lifePath, false), day: reduce(q.birthday, false) }; }), n = people.length, main = (k: number) => people.filter((q) => q.base === k), soft = (k: number) => people.filter((q) => q.base !== k && q.day === k), gone = NINE.filter((k) => !main(k).length && !soft(k).length), shared = NINE.filter((k) => main(k).length > 1);
  const cur = pick ?? shared[0] ?? gone[0] ?? people[0]?.base ?? null, pairs = people.flatMap((a, i) => people.slice(i + 1).map((b) => ({ id: `${a.p.id}-${b.p.id}`, a, b, bond: numberBond(a.base, b.base) }))), text = (k: number) => (main(k).length > 1 ? x.say[`fam.${k}.yes`] : !main(k).length && !soft(k).length ? x.say[`fam.${k}.no`] : x.n[k]?.is) ?? "";
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow="#4a3018" art={<Home people={people} tones={FAMILY_TONES} />}>
        <div className="mt-8" data-sign-wait={list ? undefined : ""}>
          {n > 0 && <ul className="flex flex-wrap gap-2.5">{people.map(({ p, i, life }) => <li key={p.id} className="flex items-center gap-2.5 rounded-full border border-white/25 py-1 pr-1 pl-4 text-[16px]"><span aria-hidden className="h-3 w-3 rounded-full" style={{ background: FAMILY_TONES[i] }} />{say(p)}<span className="font-display text-[1.35rem] leading-none text-[#E8CB8F]">{life}</span><button type="button" onClick={() => put((list ?? []).filter((q) => q.id !== p.id))} aria-label={t("remove", { name: say(p) })} className="grid h-10 w-10 place-items-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100"><Icon name="close" className="h-3.5 w-3.5" /></button></li>)}</ul>}
          {n < FAMILY_MAX ? <form onSubmit={add} noValidate className="mt-6 grid max-w-2xl items-end gap-4 sm:grid-cols-2"><div><label htmlFor={`${id}n`} className="text-[15px] text-white/80">{t("name")}</label><input id={`${id}n`} value={name} autoComplete="off" onChange={(e) => setName(e.target.value.slice(0, 24))} className={INPUT} /></div><div><label htmlFor={`${id}d`} className="text-[15px] text-white/80">{t("date")}</label><input id={`${id}d`} type="date" min="1850-01-01" value={date} aria-invalid={bad} onChange={(e) => { setDate(e.target.value); setBad(false); }} className={INPUT} /></div>{bad && <p role="alert" className="text-[16px] text-[#F0A79A] sm:col-span-2">{t("bad")}</p>}<div className="sm:col-span-2"><button type="submit" className={GOLD_BTN}><Icon name="plus" className="h-4 w-4" />{t("add")}</button></div></form> : <p className="mt-6 text-[16.5px] text-white/80">{t("full")}</p>}
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/65">{t("here")}</p>
        </div>
      </Opening>
      {n > 1 && cur && <>
        <section><h2 className={H2}>{t("nineT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("nineX")}</p>
          <div className="mt-9 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div role="group" aria-label={t("nineT")} className="grid grid-cols-3 gap-2.5">{NINE.map((k) => { const a = main(k), b = soft(k), on = k === cur; return <button key={k} type="button" aria-pressed={on} onClick={() => setPick(k)} className={cn("flex min-h-28 flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-colors sm:min-h-32 sm:p-4", on ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"), !a.length && !b.length && "border-dashed")}><span className={cn("font-display text-[2.6rem] leading-[0.8]", !a.length && "opacity-45")}>{k}</span><span className="mt-3 flex min-h-4 flex-wrap gap-1.5">{a.map((q) => <span key={q.p.id} title={say(q.p)} className="h-4 w-4 rounded-full" style={{ background: FAMILY_TONES[q.i] }} />)}{b.map((q) => <span key={`s${q.p.id}`} title={say(q.p)} className="h-4 w-4 rounded-full border-2" style={{ borderColor: FAMILY_TONES[q.i] }} />)}</span></button>; })}</div>
            <div key={cur} className="hov-two-in min-w-0" aria-live="polite"><p className="font-display text-[6rem] leading-[0.78] text-gold">{cur}</p><h3 className="mt-5 font-display text-[clamp(1.5rem,3.2vw,2rem)] leading-snug">{main(cur).length > 1 ? t("have", { who: main(cur).map((q) => say(q.p)).join(", ") }) : main(cur).length ? t("one", { who: say(main(cur)[0]!.p) }) : soft(cur).length ? t("softly", { who: soft(cur).map((q) => say(q.p)).join(", ") }) : t("nobody")}</h3><p className="mt-4 max-w-xl text-[18px] leading-[1.65]">{text(cur)}</p></div>
          </div><p className="mt-7 max-w-2xl text-[15.5px] leading-relaxed opacity-75">{t("dots")}</p></section>
        <section><h2 className={H2}>{t("pairsT")}</h2><ul className={cn("mt-8 border-b", line)}>{pairs.map((q) => { const open = two === q.id; return <li key={q.id} className={cn("border-t", line)}><button type="button" aria-expanded={open} onClick={() => setTwo(open ? null : q.id)} className="flex min-h-20 w-full flex-wrap items-center gap-x-5 gap-y-1 py-4 text-left hover:text-gold"><span className="font-display text-[1.45rem] leading-tight">{say(q.a.p)} {q.a.life} <span className="opacity-45">·</span> {say(q.b.p)} {q.b.life}</span><span className="flex items-center gap-2.5 text-[16px] opacity-80"><span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: BOND[q.bond] === "#F6E3B8" ? "#C9A46A" : BOND[q.bond] }} />{t(`bond.${q.bond}`)}</span><Icon name="plus" className={cn("ml-auto h-4 w-4 shrink-0 transition-transform", open && "rotate-45")} /></button>{open && <p className="max-w-3xl pb-7 text-[17.5px] leading-[1.65]">{x.pairs[[q.a.base, q.b.base].sort((a, b) => a - b).join("-")]}</p>}</li>; })}</ul></section>
      </>}
      {n === 1 && <p className="max-w-2xl font-display text-[clamp(1.5rem,3.4vw,2.1rem)] leading-snug">{t("alone")}</p>}
    </div>
  );
}
/** A house at night: nine windows, lit where somebody has the number. */
function Home({ people, tones }: { people: { i: number; base: number; day: number }[]; tones: string[] }) {
  return <svg viewBox="0 0 400 400" aria-hidden className="mx-auto w-full max-w-[380px]"><path d="M48 158 200 34 352 158" fill="none" stroke="#C9A46A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M76 146V384H324V146" fill="#24160f" stroke="#C9A46A" strokeOpacity=".55" strokeWidth="2" /><circle cx="200" cy="106" r="20" fill="none" stroke="#C9A46A" strokeOpacity=".6" strokeWidth="2" /><path d="M200 86V126M180 106H220" stroke="#C9A46A" strokeOpacity=".6" strokeWidth="2" />
    {NINE.map((k, i) => { const x = 98 + (i % 3) * 74, y = 156 + Math.floor(i / 3) * 74, a = people.filter((p) => p.base === k), b = people.filter((p) => p.base !== k && p.day === k), lit = a.length ? 1 : b.length ? 0.4 : 0; return <g key={k}><rect x={x} y={y} width="56" height="62" rx="7" fill="#120b08" stroke="#C9A46A" strokeOpacity=".5" strokeWidth="1.5" />{lit > 0 && <rect x={x} y={y} width="56" height="62" rx="7" fill={tones[(a[0] ?? b[0])!.i]} fillOpacity={lit} className="transition-[fill-opacity] duration-700" />}<text x={x + 28} y={y + 42} textAnchor="middle" fontSize="31" fill={lit === 1 ? "#1A0A14" : "#F3E9DD"} fillOpacity={lit ? 1 : 0.4} className="font-display">{k}</text></g>; })}</svg>;
}
