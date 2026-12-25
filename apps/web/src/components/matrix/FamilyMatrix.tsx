"use client";
// D31 (switch «familyMatrix»): up to six people around a table. An energy a person has at least twice is there to give; one that is missing
// from all 18 points is received from whoever has it. Works for one person too: what is to spare, what is looked for, which branch weighs more.
// Names and dates stay in this browser (localStorage «hov.family»): they belong to other people and are never sent.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, INPUT, lineOf, MiniCard, Opening } from "@/components/mine/kit";
import { ShareButton } from "@/components/ui/ShareButton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { arcana, destinyMatrix, type Matrix } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { useOracle } from "./OracleProvider";

type P = { id: string; name: string; date: string };
const KEY = "hov.family", MAX = 6, ALL = Array.from({ length: 22 }, (_, i) => i + 1);
const okDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && Number(d.slice(0, 4)) >= 1850;
const load = (): P[] => { try { const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(x) ? (x as P[]).filter((p) => p && typeof p.name === "string" && okDate(String(p.date))).slice(0, MAX) : []; } catch { return []; } };
const save = (l: P[]) => { try { if (l.length) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
const TONES = ["#C9A46A", "#D98CA0", "#7FA8C9", "#8FB58A", "#B79AD1", "#E08A5B"];

/** How many times each energy is in the 18 points of a matrix. */
const count = (m: Matrix) => { const c: number[] = Array(23).fill(0); for (const v of Object.values(m)) c[v]!++; return c; };
const F: (keyof Matrix)[] = ["fatherAncestry", "fatherKarma"], M: (keyof Matrix)[] = ["motherAncestry", "motherKarma"];
const back = (m: Matrix, own: (keyof Matrix)[]) => { const mine = new Set(own.map((k) => m[k])), skip = new Set([...F, ...M]); return (Object.keys(m) as (keyof Matrix)[]).filter((k) => !skip.has(k) && mine.has(m[k])).length; };
const at = (i: number, n: number, r: number) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [+(200 + r * Math.cos(a)).toFixed(1), +(200 + r * Math.sin(a)).toFixed(1)] as const; };

export function FamilyMatrix({ app }: { app?: boolean }) {
  const t = useTranslations("FamilyMatrix"), lang = pickLang(useLocale()), id = useId(), birth = useBirth(), { arcanum } = useOracle(), line = lineOf(app);
  const [list, setList] = useState<P[] | null>(null), [name, setName] = useState(""), [date, setDate] = useState(""), [bad, setBad] = useState(false), [sel, setSel] = useState<string>(""), [sure, setSure] = useState(false);
  useEffect(() => { if (list) return; const l = load(); if (l.length) { setList(l); setSel(l[0]!.id); } else if (birth.ready) { const me = okDate(birth.date) ? [{ id: "me", name: "", date: birth.date }] : []; setList(me); setSel(me[0]?.id ?? ""); } }, [birth.ready, birth.date, list]);
  const put = (l: P[]) => { setList(l); save(l); };
  const say = (p: P) => p.name || (p.id === "me" ? t("you") : `${p.date.slice(8)}.${p.date.slice(5, 7)}`);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!okDate(date)) return setBad(true);
    const p = { id: `p${Date.now().toString(36)}`, name: name.trim().slice(0, 24), date };
    put([...(list ?? []), p]); setSel(p.id); setName(""); setDate(""); setBad(false); track("family.add");
  };
  const people = useMemo(() => (list ?? []).map((p) => { const m = destinyMatrix(p.date); return { ...p, m, c: count(m) }; }), [list]);
  const n = people.length, flow = (a: number, b: number) => (a === b ? [] : ALL.filter((k) => people[a]!.c[k]! >= 2 && !people[b]!.c[k]));
  const s = Math.max(0, people.findIndex((p) => p.id === sel)), who = people[s];
  const out = people.map((_, a) => people.reduce((x, _p, b) => x + flow(a, b).length, 0)), inn = people.map((_, b) => people.reduce((x, _p, a) => x + flow(a, b).length, 0));
  const net = out.map((x, i) => x - inn[i]!), top = net.indexOf(Math.max(...net)), low = net.indexOf(Math.min(...net));
  const common = n > 1 ? ALL.filter((k) => people.every((p) => p.c[k])) : [], nobody = ALL.filter((k) => people.every((p) => !p.c[k]));
  const Card = ({ k, note, dir }: { k: number; note?: string; dir: "b" | "s" }) => (
    <li className={cn("grid grid-cols-[3.4rem_minmax(0,1fr)] items-start gap-4 border-t py-4", line)}>
      {app ? <MiniCard c={{ n: k }} sizes="70px" /> : <Link href={`/tarot/${k}`} aria-label={t("card", { n: k, name: arcanum(k).title[lang] })} className="rounded-[8px]"><MiniCard c={{ n: k }} sizes="70px" alt={false} /></Link>}
      <div className="min-w-0"><p className="font-display text-[1.35rem] leading-tight">{k} · {arcanum(k).title[lang]}</p><p className="mt-1 text-[16.5px] leading-relaxed opacity-90">{t(`e.${k}.${dir}` as "e.1.b")}</p>{note && <p className="mt-1 text-[15px] text-gold">{note}</p>}</div>
    </li>);
  /** One row for each energy, with everyone it goes to (or comes from). */
  const rows = (dir: "out" | "in") => ALL.map((k) => ({ k, with: people.flatMap((p, i) => ((dir === "out" ? flow(s, i) : flow(i, s)).includes(k) ? [say(p)] : [])) })).filter((r) => r.with.length).sort((a, b) => b.with.length - a.with.length).slice(0, 5);
  const plenty = who ? ALL.filter((k) => who.c[k]! >= 2).sort((a, b) => who.c[b]! - who.c[a]!).slice(0, 4) : [], miss = who ? ALL.filter((k) => !who.c[k]).slice(0, 4) : [];
  const f = who ? back(who.m, F) : 0, mo = who ? back(who.m, M) : 0;
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="family" title={t("title")} lead={t("lead")} glow="#34204a">
        <div className="mt-9" data-sign-wait={list ? undefined : ""}>
          {n > 0 && <ul className="flex flex-wrap gap-2.5">{people.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2 rounded-full border border-white/25 py-1 pr-1 pl-4 text-[16px]"><span aria-hidden className="h-3 w-3 rounded-full" style={{ background: TONES[i] }} />{say(p)}
              <button type="button" onClick={() => { const l = (list ?? []).filter((x) => x.id !== p.id); put(l); if (sel === p.id) setSel(l[0]?.id ?? ""); }} aria-label={t("remove", { name: say(p) })} className="grid h-10 w-10 place-items-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100"><Icon name="close" className="h-3.5 w-3.5" /></button></li>))}</ul>}
          {n < MAX ? (
            <form onSubmit={add} noValidate className="mt-6 grid max-w-3xl items-end gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
              <div><label htmlFor={`${id}n`} className="text-[15px] text-white/80">{t("name")}</label><input id={`${id}n`} value={name} onChange={(e) => setName(e.target.value.slice(0, 24))} placeholder={t("namePh")} autoComplete="off" className={INPUT} /></div>
              <div><label htmlFor={`${id}d`} className="text-[15px] text-white/80">{t("date")}</label><input id={`${id}d`} type="date" min="1850-01-01" value={date} onChange={(e) => { setDate(e.target.value); setBad(false); }} aria-invalid={bad} className={INPUT} /></div>
              <button type="submit" className={GOLD_BTN}><Icon name="plus" className="h-4 w-4" />{t("add")}</button>
              {bad && <p role="alert" className="text-[16px] text-[#F0A79A] sm:col-span-3">{t("bad")}</p>}
            </form>) : <p className="mt-6 text-[16.5px] text-white/80">{t("full")}</p>}
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-white/65">{t("here")}{n > 1 && <> <button type="button" onClick={() => { if (!sure) return setSure(true); setSure(false); put([]); setSel(""); }} onBlur={() => setSure(false)} className="min-h-10 underline underline-offset-4 hover:text-white">{t(sure ? "clearSure" : "clear")}</button></>}</p>
        </div>
      </Opening>

      {list && !n && <p className="max-w-2xl font-display text-[1.7rem] leading-snug">{t("start")}</p>}

      {who && n > 1 && (
        <section>
          <h2 className={H2}>{t("wheel")}</h2><p className="mt-3 text-[16.5px] opacity-80">{t("wheelHint")}</p>
          <div className="mt-6 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <svg viewBox="0 0 400 400" className="mx-auto block w-full max-w-[560px]" role="group" aria-label={t("wheel")}>
                <circle cx="200" cy="200" r="142" fill="none" stroke="currentColor" strokeOpacity=".14" />
                {people.flatMap((_, a) => people.map((_p, b) => { const w = flow(a, b).length; if (!w) return null; const [x1, y1] = at(a, n, 142), [x2, y2] = at(b, n, 142), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, k = n === 2 ? 0.5 : 0.24, cx = +(mx + (y2 - y1) * k).toFixed(1), cy = +(my - (x2 - x1) * k).toFixed(1), on = a === s || b === s;
                  return <path key={`${a}-${b}`} d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`} fill="none" stroke={TONES[a]} strokeLinecap="round" strokeWidth={1.2 + w * 1.5} strokeOpacity={on ? 0.85 : 0.13} className="transition-[stroke-opacity] duration-500" />; }))}
                {people.map((p, i) => { const [x, y] = at(i, n, 142), on = i === s; return (
                  <g key={p.id} role="button" tabIndex={0} aria-pressed={on} aria-label={say(p)} onClick={() => setSel(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(p.id); } }} className="cursor-pointer outline-offset-4">
                    <circle cx={x} cy={y} r={on ? 37 : 32} fill={TONES[i]} stroke="#1A0A14" strokeOpacity=".35" className="transition-all duration-300" />
                    <text x={x} y={y + 5.5} textAnchor="middle" fontSize={say(p).length > 8 ? 11.5 : 15} fill="#1A0A14">{say(p).length > 10 ? `${say(p).slice(0, 9)}…` : say(p)}</text>
                  </g>); })}
              </svg>
              <p className="mt-4 text-center font-display text-[1.35rem] leading-snug">{net[top] === net[low] ? t("even") : <>{t("most", { name: say(people[top]!) })}<br />{t("least", { name: say(people[low]!) })}</>}</p>
            </div>
            <div className="min-w-0 space-y-10" aria-live="polite">{(["out", "in"] as const).map((d) => { const r = rows(d); return (
              <div key={d}><h3 className="font-display text-[1.9rem] leading-tight">{t(d === "out" ? "gives" : "gets", { name: say(who) })}</h3>
                {r.length ? <ul className={cn("mt-4 border-b", line)}>{r.map((x) => <Card key={x.k} k={x.k} dir="b" note={t(d === "out" ? "to" : "via", { name: x.with.join(", ") })} />)}</ul> : <p className="mt-3 text-[16.5px] leading-relaxed opacity-80">{t("nobody")}</p>}
              </div>); })}</div>
          </div>
        </section>)}

      {who && (
        <section>
          <h2 className={H2}>{t("self", { name: say(who) })}</h2>
          <div className="mt-7 grid gap-12 md:grid-cols-2 md:gap-16">{([["selfPlenty", plenty, "b"], ["selfMiss", miss, "s"]] as const).map(([k, l, dir]) => l.length > 0 && (
            <div key={k}><h3 className="font-display text-[1.7rem] leading-tight">{t(k)}</h3><p className="mt-2 text-[16px] leading-relaxed opacity-80">{t(`${k}X`)}</p><ul className={cn("mt-5 border-b", line)}>{l.map((x) => <Card key={x} k={x} dir={dir} />)}</ul></div>))}</div>
          <div className={cn("mt-12 border-t pt-8", line)}>
            <h3 className="font-display text-[1.7rem] leading-tight">{t("sides")}</h3>
            <p className="mt-2 text-[17px] leading-relaxed opacity-90">{f === mo ? t(f ? "sideE" : "side0", { n: f }) : t(f > mo ? "sideF" : "sideM", { n: Math.max(f, mo), m: Math.min(f, mo) })}</p>
            <div className="mt-6 grid gap-8 sm:grid-cols-2">{([["father", F], ["mother", M]] as const).map(([k, keys]) => <div key={k}><p className="text-[16px] opacity-80">{t(k)}</p><ul className={cn("mt-2 border-b", line)}>{[...new Set(keys.map((x) => who.m[x]))].map((x) => <Card key={x} k={x} dir="b" />)}</ul></div>)}</div>
          </div>
        </section>)}

      {n > 1 && (
        <section>
          <h2 className={H2}>{t("all")}</h2>
          <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            {(() => { const k = arcana(people.reduce((x, p) => x + p.m.core, 0)); return <div><MiniCard c={{ n: k }} sizes="260px" className="max-w-[230px]" /><p className="mt-5 text-[16px] opacity-80">{t("houseCard")}</p><p className="font-display text-[1.9rem] leading-tight">{k} · {arcanum(k).title[lang]}</p><p className="mt-2 text-[17px] leading-relaxed opacity-90">{t(`e.${k}.b` as "e.1.b")}</p></div>; })()}
            <div className="grid gap-12 sm:grid-cols-2">{([["same", common, "sameNo", "", "b"], ["none", nobody, "noneNo", "noneX", "s"]] as const).map(([k, l, no, x, dir]) => <div key={k}><h3 className="font-display text-[1.7rem] leading-tight">{t(k)}</h3>{x && l.length > 0 && <p className="mt-2 text-[16px] leading-relaxed opacity-80">{t(x)}</p>}{l.length ? <ul className={cn("mt-4 border-b", line)}>{l.slice(0, 4).map((e) => <Card key={e} k={e} dir={dir} />)}</ul> : <p className="mt-3 text-[16.5px] leading-relaxed opacity-85">{t(no)}</p>}</div>)}</div>
          </div>
        </section>)}

      {who && <div className={cn("grid gap-8 border-t pt-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end", line)}>
        <div className="max-w-2xl"><h2 className="font-display text-[1.5rem]">{t("how")}</h2><p className="mt-2 text-[16px] leading-relaxed opacity-80">{t("howX")}</p></div>
        <div className="flex flex-wrap items-center gap-6">{!app && <Link href="/matrix" className="inline-flex min-h-12 items-center gap-2.5 text-[17px] underline underline-offset-[6px] hover:text-gold">{t("matrix")}<Icon name="arrow" className="h-4 w-4" /></Link>}<ShareButton title={t("title")} tone={app ? "dark" : "light"} /></div>
      </div>}
    </div>
  );
}
