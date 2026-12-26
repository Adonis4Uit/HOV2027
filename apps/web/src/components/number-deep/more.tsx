"use client";
// N90: three more chapters of the number chart. F41 a number that repeats, F42 the name in all its forms, F43 the four elements of numbers and sky.
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useChart } from "@/components/cycles/chart";
import { Icon } from "@/components/icons/Icon";
import { H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { numberBond, reduce } from "@/lib/numerology";
import { type Elem, ELEMENTS, elemOfLon, NUMBER_ELEMENT, nameForm, repeats, tally } from "@/lib/number-more";
import { fill, usePlace } from "./bits";
import type { NumProps } from "./NumberChart";

const LEAD = "mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85";
export function AgainPart({ x, steps, name, app, ask }: NumProps) {
  const t = useTranslations("NumberMore"), place = usePlace(), line = lineOf(app), list = repeats(steps);
  return (
    <section>
      <h2 className={H2}>{t("againT")}</h2><p className={LEAD}>{t("againX")}</p>
      {!list.length && <p className="mt-9 max-w-2xl font-display text-[clamp(1.4rem,3vw,1.9rem)] leading-snug">{t("againNone")}</p>}
      {list.length > 0 && <ol className={cn("mt-10 border-b", line)}>{list.map((r) => (
        <li key={r.n} className={cn("grid gap-x-10 gap-y-6 border-t py-9 md:grid-cols-[minmax(150px,220px)_minmax(0,1fr)]", line)}>
          <div className="min-w-0"><p aria-hidden className="flex font-display flex-wrap text-[clamp(4rem,9vw,5rem)] leading-[0.85] text-gold">{r.at.slice(0, 5).map((k, i) => <span key={k} style={{ marginLeft: i ? "0.12em" : 0, opacity: 1 - i * 0.17 }}>{r.n}</span>)}</p><p className="mt-5 text-[16px] leading-snug"><span className="sr-only">{r.n}. </span>{t("times", { n: r.at.length })}: {r.at.map((k) => place(k)).join(", ")}</p></div>
          <dl className="min-w-0 space-y-5">{(["pow", "too", "bal"] as const).map((k) => <div key={k}><dt className="text-[16px] text-gold">{t(`again.${k}`)}</dt><dd className={cn("mt-1 max-w-2xl leading-relaxed", k === "pow" ? "font-display text-[clamp(1.35rem,2.8vw,1.7rem)] leading-snug" : "text-[17.5px]")}>{x.say[`again.${r.n}.${k}`]}</dd></div>)}</dl>
        </li>))}</ol>}
      {!name && <p className="mt-7 max-w-2xl text-[16.5px] leading-relaxed">{t("againName")} <button type="button" onClick={ask} className="min-h-11 underline underline-offset-[6px] hover:text-gold">{t("addName")}</button></p>}
    </section>
  );
}

const FORMS = ["full", "nick", "art", "net"] as const;
export function FormsPart({ x, steps, name, app }: NumProps) {
  const t = useTranslations("NumberMore"), line = lineOf(app), [v, setV] = useState<Record<string, string>>({}), life = reduce(steps[0]!.n, false), val = (k: string) => v[k] ?? (k === "full" ? name : "");
  const got = FORMS.map((k) => ({ k, s: val(k).trim(), f: nameForm(val(k)) })).filter((q): q is typeof q & { f: NonNullable<ReturnType<typeof nameForm>> } => !!q.f), near = got.find((q) => ["same", "friends"].includes(numberBond(q.f.n, life))), kinds = new Set(got.map((q) => reduce(q.f.n, false)));
  return (
    <section>
      <h2 className={H2}>{t("formsT")}</h2><p className={LEAD}>{t("formsX")}</p>
      <div className={cn("mt-9 border-b", line)}>{FORMS.map((k) => { const f = nameForm(val(k)); return (
        <div key={k} className={cn("grid gap-x-10 gap-y-5 border-t py-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]", line)}>
          <label className="block min-w-0"><span className="text-[16px] opacity-80">{t(`form.${k}`)}</span><input value={val(k)} maxLength={70} autoComplete="off" placeholder={t(`ph.${k}`)} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={cn("mt-1 block h-14 w-full border-b bg-transparent font-display text-[1.5rem] outline-none placeholder:opacity-40 focus:border-gold", line)} /></label>
          {f && <div key={f.n} className="hov-two-in grid min-w-0 grid-cols-[62px_minmax(0,1fr)] gap-5"><p className="font-display text-[3.6rem] leading-[0.85] text-gold tabular-nums">{f.n}</p><div className="min-w-0"><p className="font-display text-[1.3rem] leading-snug">{x.say[`voice.${reduce(f.n, false)}`]}</p><p className="mt-2 text-[17px] leading-relaxed">{x.n[f.n]?.make}</p>{f.mask && <p className="mt-2 text-[16px] leading-relaxed opacity-75">{x.n[f.mask]?.mask}</p>}</div></div>}
        </div>); })}</div>
      {got.length > 1 && <div aria-live="polite" className="mt-8 max-w-3xl space-y-3 font-display text-[clamp(1.3rem,2.8vw,1.7rem)] leading-snug [overflow-wrap:anywhere]"><p>{kinds.size === 1 ? t("formsOne") : t("formsMany", { n: kinds.size })}</p><p>{near ? t("formsNear", { name: near.s, n: life }) : t("formsFar", { n: life })}</p></div>}
      <p className="mt-6 text-[15.5px] opacity-70">{t("formsNote")}</p>
    </section>
  );
}

export const TINT: Record<Elem, string> = { fire: "#D9573B", earth: "#7C8A4C", air: "#D9B45B", water: "#4C86B8" };
export function ElementsPart({ x, steps, name, ask, born, app }: NumProps) {
  const t = useTranslations("NumberMore"), line = lineOf(app), c = useChart(born), sky = c ? tally([...(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const).map((b) => elemOfLon(c.lon[b])), ...(c.asc == null ? [] : [elemOfLon(c.asc)])]) : null;
  const num = tally(steps.filter((s) => s.k !== "year").map((s) => NUMBER_ELEMENT[reduce(s.n, false)]!), sky?.top);
  const gone = ELEMENTS.filter((e) => !num.c[e]), given = sky ? gone.filter((e) => sky.c[e] >= 2) : [], thin = sky ? gone.filter((e) => sky.c[e] < 2) : [], el = (e: Elem) => t(`el.${e}`), join = (l: Elem[]) => l.map(el).join(", ");
  const bar = (n: number, max: number, e: Elem) => <span aria-hidden className="block h-3 overflow-hidden rounded-full bg-current/12"><span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(n / Math.max(1, max)) * 100}%`, background: TINT[e] }} /></span>;
  return (
    <section>
      <h2 className={H2}>{t("elT")}</h2><p className={LEAD}>{t("elX")}</p>
      <p className="mt-9 max-w-3xl font-display text-[clamp(1.5rem,3.4vw,2.1rem)] leading-snug">{sky ? fill(x.say[num.top === sky.top ? "esky.same" : "esky.diff"]!, { a: el(num.top), b: el(sky.top) }) : x.say[`elem.${num.top}.much`]}</p>
      <ul className="mt-10 grid gap-x-14 md:grid-cols-2">{ELEMENTS.map((e) => (
        <li key={e} className={cn("border-t py-7", line)}>
          <div className="flex items-center gap-3"><span style={{ color: TINT[e] }}><Icon name={e} className="h-6 w-6" /></span><h3 className="font-display text-[1.6rem] leading-none first-letter:uppercase">{t(`name.${e}`)}</h3></div>
          <dl className="mt-5 space-y-3 text-[15.5px]"><div><div className="flex justify-between gap-4 pb-1.5"><dt>{t("inNum")}</dt><dd className="tabular-nums">{num.c[e]}</dd></div>{bar(num.c[e], num.total, e)}</div>{sky && <div><div className="flex justify-between gap-4 pb-1.5"><dt>{t("inSky")}</dt><dd className="tabular-nums">{sky.c[e]}</dd></div>{bar(sky.c[e], sky.total, e)}</div>}</dl>
          <p className="mt-5 text-[17px] leading-relaxed">{x.say[`elem.${e}.${!num.c[e] ? "none" : num.total > 3 && num.c[e] / num.total >= 0.4 ? "much" : "is"}`]}</p>{!num.c[e] && <p className="mt-2 text-[17px] leading-relaxed opacity-80">{x.say[`elem.${e}.add`]}</p>}
        </li>))}</ul>
      {(given.length > 0 || thin.length > 0) && <div className={cn("space-y-3 border-t pt-7 text-[17.5px] leading-relaxed", line)}>{given.length > 0 && <p className="max-w-3xl">{fill(x.say["esky.fill"]!, { a: join(given) })}</p>}{thin.length > 0 && <p className="max-w-3xl">{fill(x.say["esky.lack"]!, { a: join(thin) })}</p>}</div>}
      {!name && <p className="mt-6 max-w-2xl text-[16.5px] leading-relaxed">{t("elName")} <button type="button" onClick={ask} className="min-h-11 underline underline-offset-[6px] hover:text-gold">{t("addName")}</button></p>}
      <p className="mt-6 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t(born?.time && born.city ? "elNote" : "elNoteHour")}</p>
    </section>
  );
}
