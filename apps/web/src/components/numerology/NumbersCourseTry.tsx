"use client";
// The live part of each lesson of the numbers course: every sum is made with the visitor's own date and name.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth } from "@/components/auth/useBirth";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { LETTER, letters, NUMBER_PLANET, numerology, personalCycles, reduce, VOWELS } from "@/lib/numerology";
import { dateDigits, DIGIT_TINT, type NumLesson, single, sumSteps } from "@/lib/numbers-course";
import { pickLang } from "@/lib/tarot";

export type You = { date: string; setDate: (v: string) => void; name: string; setName: (v: string) => void };
const isDate = (s: string) => /^(19|20)\d{2}-\d{2}-\d{2}$/.test(s), N9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const FIELD = "h-13 w-full border-b border-white/40 bg-transparent text-[19px] text-[#F6EBD2] [color-scheme:dark] placeholder:text-white/35 focus:border-[#E8CB8F] focus:outline-none";

function Coin({ n, on, dim, onClick, label, badge }: { n: number; on?: boolean; dim?: boolean; onClick?: () => void; label?: string; badge?: string }) {
  const c = DIGIT_TINT[single(n) - 1]!;
  return <button type="button" onClick={onClick} aria-pressed={on} aria-label={label} className={cn("relative grid aspect-square w-full place-items-center rounded-full border font-display text-[clamp(1.5rem,6.6vw,2.3rem)] leading-none transition duration-300 active:scale-95", on ? "scale-105 border-[#FFE3A3] text-white shadow-[0_0_26px_1px_var(--c)]" : dim ? "border-dashed border-white/30 text-white/45" : "border-white/25 text-white/90 hover:brightness-125")} style={{ "--c": c, background: on ? c : dim ? "transparent" : `color-mix(in srgb, ${c} 42%, #120b18)` } as React.CSSProperties}>{n}{badge && <span className="absolute -top-1 -right-1 grid h-6 min-w-6 place-items-center rounded-full bg-[#E8CB8F] px-1 font-sans text-[13px] text-[#1A0A14]">{badge}</span>}</button>;
}
const DateField = ({ you, label }: { you: You; label: string }) => <label className="block"><span className="block text-[15px] text-white/75">{label}</span><input type="date" min="1900-01-01" value={you.date} onChange={(e) => you.setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className={FIELD} /></label>;

function Sum({ parts, of }: { parts: number[][]; of: number }) {
  // «1984»: 1 + 9 + 8 + 4 = 22
  if (!parts.length) return <p className="text-[18px] tabular-nums">{of}</p>;
  return <>{parts.map((p, i) => <p key={i} className="text-[18px] leading-relaxed tabular-nums">{p.join(" + ")} = <b className="font-medium text-[#FFD98A]">{p.reduce((a, b) => a + b, 0)}</b></p>)}</>;
}

export function LessonTry({ k, you }: { k: NumLesson; you: You }) {
  const t = useTranslations("NumbersCourse.try"), tp = useTranslations("NumerologyMore"), ty = useTranslations("NineSteps"), tm = useTranslations("MissingNumbers");
  const { meaning } = useOracle(), lang = pickLang(useLocale());
  const [pick, setPick] = useState<number | null>(null), [any, setAny] = useState(29), [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const ok = isDate(you.date), [y, m, d] = ok ? (you.date.split("-").map(Number) as [number, number, number]) : [0, 0, 0], num = ok ? numerology(you.date) : null;
  const planet = (n: number) => tp(`planet.${NUMBER_PLANET[n] ?? "venus"}` as "planet.venus");
  const Name = ({ n, more }: { n: number; more?: React.ReactNode }) => <div key={n} className="animate-[hov-fade-in_.45s_both]"><p className="text-[15px] text-[#E8CB8F]">{n > 9 ? tp("master") : planet(n)}</p><p className="mt-1 font-display text-[clamp(1.6rem,5vw,2.1rem)] leading-tight">{n} · {meaning(n).title[lang]}</p><p className="mt-2 text-[17px] leading-relaxed text-white/85">{meaning(n).essence[lang]}</p>{more}</div>;

  if (k === "digits") { const on = pick ?? 1; return <><div className="grid grid-cols-5 gap-3 sm:grid-cols-9">{N9.map((n) => <Coin key={n} n={n} on={on === n} onClick={() => setPick(n)} />)}</div><div aria-live="polite" className="mt-7 min-h-[132px]"><Name n={on} /></div></>; }

  if (k === "path") {
    const rows = ok ? ([[t("d"), d], [t("m"), m], [t("y"), y]] as const).map(([l, v]) => ({ l, v, r: reduce(v), s: sumSteps(v) })) : [], tot = rows.reduce((a, r) => a + r.r, 0);
    return <><DateField you={you} label={t("date")} />{num ? <><dl className="mt-6 space-y-4">{rows.map((r) => <div key={r.l} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-t border-white/12 pt-3"><dt className="text-[16px] text-white/70">{r.l} <span className="tabular-nums">{r.v}</span></dt><dd><Sum parts={r.s} of={r.r} /></dd></div>)}<div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-t border-white/12 pt-3"><dt className="text-[16px] text-white/70">{t("all")}</dt><dd><p className="text-[18px] tabular-nums">{rows.map((r) => r.r).join(" + ")} = <b className="font-medium text-[#FFD98A]">{tot}</b></p>{sumSteps(tot).length > 0 && <Sum parts={sumSteps(tot)} of={tot} />}</dd></div></dl><div aria-live="polite" className="mt-6 border-t border-[#E8CB8F]/50 pt-5"><Name n={num.lifePath} /></div></> : <p className="mt-5 text-[17px] text-white/70">{t("needDate")}</p>}</>;
  }

  if (k === "masters") {
    const steps = sumSteps(any), end = reduce(any), low = reduce(any, false);
    return <><label className="block"><span className="flex items-baseline justify-between gap-4 text-[15px] text-white/75">{t("slide")}<output className="font-display text-5xl leading-none text-[#F6EBD2] tabular-nums">{any}</output></span><input type="range" min={10} max={99} value={any} onChange={(e) => setAny(Number(e.target.value))} className="mt-5 h-8 w-full accent-[#E8CB8F]" /></label>
      <div className="mt-2 flex flex-wrap gap-2">{[29, 38, 58, 22, 67].map((n) => <button key={n} type="button" onClick={() => setAny(n)} aria-pressed={any === n} className={cn("min-h-11 min-w-14 rounded-full border px-4 text-[17px] tabular-nums", any === n ? "border-[#E8CB8F] bg-[#E8CB8F] text-[#1A0A14]" : "border-white/25")}>{n}</button>)}</div>
      <div aria-live="polite" className="mt-6 border-t border-white/12 pt-5"><Sum parts={steps} of={any} /><p className="mt-3 text-[18px] leading-relaxed">{end > 9 ? t("stop", { n: end, low }) : t("goOn", { n: end })}</p></div></>;
  }

  if (k === "name") {
    const l = letters(you.name), sum = (f: (c: string) => boolean) => reduce([...l].filter(f).reduce((a, c) => a + (LETTER[c] ?? 0), 0));
    return <><label className="block"><span className="block text-[15px] text-white/75">{t("name")}</span><input value={you.name} maxLength={60} autoComplete="off" onChange={(e) => you.setName(e.target.value)} placeholder={t("nameEg")} className={cn(FIELD, "font-display text-[26px]")} /></label>
      {l ? <><div className="mt-6 flex flex-wrap gap-1.5">{[...l].map((c, i) => <span key={i} className={cn("grid w-9 rounded-lg border py-1.5 text-center", VOWELS.has(c) ? "border-[#E8CB8F]/70 bg-[#E8CB8F]/15" : "border-white/15")}><span className="font-display text-xl leading-none uppercase">{c}</span><span className="mt-1 text-[14px] leading-none text-white/75 tabular-nums">{LETTER[c]}</span></span>)}</div>
        <dl aria-live="polite" className="mt-6">{([["expression", () => true], ["soul", (c: string) => VOWELS.has(c)], ["persona", (c: string) => !VOWELS.has(c)]] as const).map(([x, f]) => { const n = sum(f); return <div key={x} className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-baseline gap-x-4 border-t border-white/12 py-3.5"><dt className="font-display text-4xl leading-none text-[#FFD98A] tabular-nums">{n || "–"}</dt><dd><span className="block text-[17px]">{t(x)}</span>{n > 0 && <span className="block text-[16px] text-white/70">{meaning(n).title[lang]}</span>}</dd></div>; })}</dl></> : <p className="mt-5 text-[17px] text-white/70">{t("needName")}</p>}</>;
  }

  if (k === "year") {
    const c = ok && now ? personalCycles(you.date, now) : null, on = pick ?? c?.year ?? 1, yr = now?.getFullYear() ?? 2026;
    return <><DateField you={you} label={t("date")} /><div className="mt-6 grid grid-cols-5 gap-3 sm:grid-cols-9">{N9.map((n) => <Coin key={n} n={n} on={on === n} onClick={() => setPick(n)} badge={c?.year === n ? "★" : undefined} label={c ? `${n}, ${yr + ((n - c.year + 9) % 9)}` : String(n)} />)}</div>
      <div aria-live="polite" className="mt-6 min-h-[120px]"><div key={on} className="animate-[hov-fade-in_.45s_both]"><p className="text-[15px] text-[#E8CB8F]">{ty("step", { n: on })}{c ? ` · ${yr + ((on - c.year + 9) % 9)}` : ""}{c?.year === on ? ` · ${ty("here")}` : ""}</p><p className="mt-1 font-display text-[clamp(1.6rem,5vw,2.1rem)] leading-tight">{ty(`y.${on}.t` as "y.1.t")}</p><p className="mt-2 text-[17px] leading-relaxed text-white/85">{ty(`y.${on}.d` as "y.1.d")}</p></div></div>
      {c && <p className="mt-5 border-t border-white/12 pt-4 text-[17px]">{t("today", { m: c.month, d: c.day })}</p>}</>;
  }

  if (k === "square") {
    const c = ok ? dateDigits(you.date) : null, miss = c ? N9.filter((n) => !c[n]) : [], on = pick ?? miss[0] ?? 1, it = (tm.raw("n") as { gift: string; miss: string; colour: string }[])[on - 1]!;
    return <><DateField you={you} label={t("date")} /><div className="mt-7 grid gap-7 sm:grid-cols-[minmax(0,230px)_minmax(0,1fr)] sm:items-center"><div className="mx-auto grid w-full max-w-[230px] grid-cols-3 gap-3">{[1, 4, 7, 2, 5, 8, 3, 6, 9].map((n) => <Coin key={n} n={n} on={on === n} dim={!!c && !c[n]} onClick={() => setPick(n)} badge={c && c[n]! > 1 ? `×${c[n]}` : undefined} />)}</div>
      <div aria-live="polite">{c ? <div key={on} className="animate-[hov-fade-in_.45s_both]"><p className="font-display text-[clamp(1.5rem,4.6vw,1.9rem)] leading-tight">{on} · {it.gift}</p><p className="mt-2 text-[17px] leading-relaxed text-white/85">{c[on] ? (c[on]! > 1 ? t("many", { n: c[on]! }) : t("once")) : it.miss}</p></div> : <p className="text-[17px] text-white/70">{t("needDate")}</p>}</div></div></>;
  }

  const c = ok ? dateDigits(you.date) : null, tint = tm.raw("n") as { colour: string }[], lp = num ? single(num.lifePath) : 0, rows = num && now ? ([["sPath", num.lifePath], ["sDay", num.birthday], ["sYear", personalCycles(you.date, now).year], ...(letters(you.name) ? [["sName", numerology(you.date, you.name).expression!] as const] : [])] as const) : [];
  return <><DateField you={you} label={t("date")} />{num && c ? <><ul className="mt-6">{rows.map(([x, n]) => <li key={x} className="grid grid-cols-[3.25rem_minmax(0,1fr)_2.5rem] items-center gap-x-4 border-t border-white/12 py-3"><span className="font-display text-4xl leading-none text-[#FFD98A] tabular-nums">{n}</span><span><span className="block text-[17px]">{t(x)}</span><span className="block text-[16px] text-white/70">{planet(n)}, {tint[single(n) - 1]!.colour}</span></span><span aria-hidden className="h-10 w-10 rounded-full border border-white/25" style={{ background: DIGIT_TINT[single(n) - 1] }} /></li>)}</ul>
    <p className="mt-5 border-t border-[#E8CB8F]/50 pt-5 font-display text-[clamp(1.4rem,4.4vw,1.8rem)] leading-snug">{meaning(lp).essence[lang]}</p>{N9.some((n) => !c[n]) && <p className="mt-3 text-[17px] leading-relaxed text-white/85">{t("missing", { list: N9.filter((n) => !c[n]).map((n) => `${n} (${tint[n - 1]!.colour})`).join(", ") })}</p>}</> : <p className="mt-5 text-[17px] text-white/70">{t("needDate")}</p>}</>;
}
