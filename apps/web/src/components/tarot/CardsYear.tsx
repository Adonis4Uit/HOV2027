"use client";
// G46 (switch «cardsYear»): the cards of a year: which suits and which figures came out, month by month, and the story they tell. Only from what she kept.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { CardName } from "@/components/matrix/CardName";
import { H2, lineOf, MiniCard, useCardName } from "@/components/mine/kit";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useMyYear } from "@/lib/my-year";
import { useTarotLog } from "@/lib/tarot-log";
import { cardPath } from "./CardNotebook";

const KIND = ["major", "cups", "wands", "pentacles", "swords"] as const;
type Kind = (typeof KIND)[number];
/** The same order as the numbers of the deck: 1–22, cups, wands, pentacles, swords. */
const kindOf = (n: number): Kind => (n <= 22 ? "major" : KIND[1 + Math.floor((n - 23) / 14)]!), court = (n: number) => n > 22 && (n - 23) % 14 >= 10;
const TINT: Record<Kind, string> = { major: "#8C5A86", cups: "#4E86A8", wands: "#C9673F", pentacles: "#8A8B45", swords: "#8895A8" };
type Month = { m: number; all: number; by: Record<Kind, number>; top: Kind | null };

export function CardsYear({ year, app }: { year: number; app?: boolean }) {
  const t = useTranslations("CardsYear"), fmt = useFormatter(), on = useFeature("cardsYear"), y = useMyYear(year), log = useTarotLog(), line = lineOf(app), { arcanum, lang, load } = useCardName(), [at, setAt] = useState<number | null>(null);
  const got = useMemo(() => {
    if (!y || !log.ready) return null;
    const days = new Map<string, number>(), seen: { m: number; n: number }[] = [], mon = (d: string) => Number(d.slice(5, 7)) - 1;
    y.daily.forEach((d) => days.set(d.day, d.card)); y.notes.forEach((d) => days.set(d.day, d.card)); days.forEach((n, d) => { if (n > 0) seen.push({ m: mon(d), n }); });
    y.readings.forEach((r) => r.data.cards.forEach((c) => seen.push({ m: mon(r.at), n: c.n }))); y.spreads.forEach((r) => r.data.cards.forEach((c) => seen.push({ m: mon(r.at), n: c.n })));
    (log.items ?? []).filter((x) => x.at.startsWith(String(year))).forEach((x) => x.data.drawn.forEach((c) => seen.push({ m: mon(x.at), n: c.n })));
    const zero = () => ({ major: 0, cups: 0, wands: 0, pentacles: 0, swords: 0 }), months: Month[] = Array.from({ length: 12 }, (_, m) => ({ m, all: 0, by: zero(), top: null })), sum = zero(), each = new Map<number, number>();
    for (const { m, n } of seen) { const k = kindOf(n), r = months[m]; if (!r) continue; r.all++; r.by[k]++; sum[k]++; each.set(n, (each.get(n) ?? 0) + 1); }
    // A month has a colour of its own when one kind clearly leads; the 22 count for more, they are fewer than a quarter of the deck.
    for (const r of months) { const o = KIND.map((k) => ({ k, v: r.by[k] * (k === "major" ? 0.75 : 1) })).sort((a, b) => b.v - a.v); if (r.all >= 3 && o[0]!.v > o[1]!.v) r.top = o[0]!.k; }
    const parts: { from: number; to: number; k: Kind }[] = []; for (const r of months) { if (!r.top) continue; const p = parts[parts.length - 1]; if (p && p.k === r.top && p.to === r.m - 1) p.to = r.m; else parts.push({ from: r.m, to: r.m, k: r.top }); }
    const often = (f: (n: number) => boolean, max: number) => [...each].filter(([n, v]) => v > 1 && f(n)).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, max);
    return { all: seen.length, months, sum, parts, top: often((n) => !court(n), 4), people: often(court, 3), max: Math.max(1, ...months.map((r) => r.all)) };
  }, [y, log.ready, log.items, year]);
  useEffect(() => { if (got && [...got.top, ...got.people].some(([n]) => n > 22)) void load(); }, [got, load]);
  if (!on) return null;
  const name = (m: number, long = true) => fmt.dateTime(new Date(year, m, 15), { month: long ? "long" : "narrow" }), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), month = at === null ? null : got?.months[at];
  const cards = (l: [number, number][]) => <ul className="mt-6 grid grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-4">{l.map(([n, v]) => <li key={n}><Link href={app ? "/hovapp/library" : cardPath(n)} className="group block"><MiniCard c={{ n }} alt={false} sizes="150px" className="transition-transform duration-500 group-hover:-translate-y-1" /><span className="mt-2.5 block text-[16px] leading-tight"><CardName t={arcanum(n).full[lang]} /></span><span className="mt-0.5 block text-[15px] text-gold">{t("times", { n: v })}</span></Link></li>)}</ul>;
  return (
    <section aria-labelledby="cards-year"><h2 id="cards-year" className={H2}>{t("title", { y: year })}</h2>
      {!got ? <p role="status" className="mt-4 text-[17px] opacity-70">{t("wait")}</p> : got.all < 6 ? <><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{t("few")}</p><Link href={app ? "/hovapp/tarot" : "/tarot"} className="mt-5 inline-flex min-h-12 items-center text-[17px] text-gold underline underline-offset-[6px]">{t("toTarot")}</Link></> : <>
        <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{t("lead", { n: got.all })}</p>
        <div className={cn("mt-9 grid h-64 grid-cols-12 items-end gap-1.5 border-b pb-0 sm:h-80 sm:gap-3", line)}>{got.months.map((r) => (
          <button key={r.m} type="button" disabled={!r.all} aria-pressed={at === r.m} onClick={() => setAt(at === r.m ? null : r.m)} aria-label={`${name(r.m)}: ${t("cards", { n: r.all })}`} className={cn("group flex h-full flex-col justify-end transition-opacity disabled:cursor-default", at !== null && at !== r.m && "opacity-45")}>
            <span className="hov-col flex w-full origin-bottom flex-col-reverse overflow-hidden rounded-t-[6px]" style={{ height: `${(r.all / got.max) * 100}%`, animationDelay: `${r.m * 45}ms` }}>{KIND.map((k) => r.by[k] > 0 && <span key={k} style={{ flexGrow: r.by[k], background: TINT[k] }} className="block min-h-px w-full border-t border-black/10" />)}</span></button>))}</div>
        <div aria-hidden className="mt-2 grid grid-cols-12 gap-1.5 text-center text-[15px] sm:gap-3">{got.months.map((r) => <span key={r.m} className={cn(at === r.m ? "text-gold" : "opacity-70")}><span className="sm:hidden">{name(r.m, false)}</span><span className="hidden sm:inline">{fmt.dateTime(new Date(year, r.m, 15), { month: "short" }).replace(".", "")}</span></span>)}</div>
        <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2.5 text-[16px]">{KIND.map((k) => <li key={k} className="flex items-center gap-2.5"><span aria-hidden className="h-3.5 w-3.5 rounded-[3px]" style={{ background: TINT[k] }} />{t(`k.${k}`)} <span className="opacity-65">{month ? month.by[k] : got.sum[k]}</span></li>)}</ul>
        {month && <p role="status" className="mt-5 text-[17px]">{month.top ? t("monthOf", { m: cap(name(month.m)), k: t(`k.${month.top}`) }) : t("monthMix", { m: cap(name(month.m)) })}</p>}
        {got.parts.length > 0 && <div className="mt-14"><h3 className="font-display text-[1.9rem] leading-tight">{t("story")}</h3><ol className="mt-5">{got.parts.map((p, i) => <li key={i} className={cn("grid gap-x-10 gap-y-1.5 border-t py-5 md:grid-cols-[15rem_minmax(0,1fr)]", line)}><span className="flex items-start gap-3 text-[17px] text-gold"><span aria-hidden className="mt-1.5 h-3 w-3 shrink-0 rounded-[3px]" style={{ background: TINT[p.k] }} />{p.from === p.to ? cap(name(p.from)) : `${cap(name(p.from))} – ${name(p.to)}`}</span><p className="text-[17.5px] leading-relaxed">{t(`s.${p.k}`)}</p></li>)}</ol></div>}
        {(got.top.length > 0 || got.people.length > 0) && <div className="mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-2">{got.top.length > 0 && <div><h3 className="font-display text-[1.9rem] leading-tight">{t("often")}</h3>{cards(got.top)}</div>}{got.people.length > 0 && <div><h3 className="font-display text-[1.9rem] leading-tight">{t("people")}</h3><p className="mt-2 text-[17px] leading-relaxed opacity-85">{t("peopleX")}</p>{cards(got.people)}</div>}</div>}
      </>}
    </section>
  );
}

/** For the pages where the year is chosen here. */
export function CardsYearNow({ app, className }: { app?: boolean; className?: string }) {
  const t = useTranslations("CardsYear"), on = useFeature("cardsYear"), [now, setNow] = useState(0), [y, setY] = useState(0);
  useEffect(() => { const d = new Date(), k = d.getFullYear(); setNow(k); setY(d.getMonth() === 0 && d.getDate() < 15 && k > 2026 ? k - 1 : k); }, []);
  if (!on || !y) return null;
  return <div className={className}>{now > 2026 && <div role="group" aria-label={t("which")} className="mb-7 flex flex-wrap gap-2.5">{Array.from({ length: Math.min(4, now - 2025) }, (_, i) => now - i).map((v) => <button key={v} type="button" aria-pressed={v === y} onClick={() => setY(v)} className={cn("min-h-12 rounded-full border px-5 text-[16.5px]", v === y ? "border-gold bg-gold/15" : cn(lineOf(app), "hover:border-gold"))}>{v}</button>)}</div>}<CardsYear key={y} year={y} app={app} /></div>;
}
