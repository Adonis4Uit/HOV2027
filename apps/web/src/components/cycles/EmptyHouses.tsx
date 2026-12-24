"use client";
import type { AnyBody } from "@hov/astro/cycles";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { RULES } from "@/lib/planets-rules";
import { houseOf, TEN, useChart } from "./chart";
import { HousesRing, PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

const DAY = 86_400_000;
/** B19: the houses without planets, who keeps their keys and when Venus visits (switch «emptyHouses»). */
export function EmptyHouses({ signs, app }: { signs: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("EmptyHouses"), tk = useTranslations("Skies"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), [sel, setSel] = useState(0), [visit, setVisit] = useState<Map<number, { from: Date; to: Date }>>(new Map()), line = lineOf(app);
  const my = useMemo(() => { if (!c) return null; const full = new Map<number, AnyBody[]>(); for (const x of TEN) { const h = houseOf(c.first, c.lon[x]); full.set(h, [...(full.get(h) ?? []), x]); } const all = Array.from({ length: 12 }, (_, i) => i + 1); return { full, empty: all.filter((n) => !full.has(n)), taken: all.filter((n) => full.has(n)) }; }, [c]);
  useEffect(() => { setSel(my?.empty[0] ?? 0); }, [my]);
  useEffect(() => {
    if (!c) return; let off = false;
    void import("@hov/astro/skies").then(({ stays }) => { if (off) return; const m = new Map<number, { from: Date; to: Date }>(), n = Date.now(); for (const s of stays("Venus", new Date(n - 130 * DAY), new Date(n + 430 * DAY), 2)) { const h = houseOf(c.first, s.sign * 30); if (s.to.getTime() > n && !m.has(h)) m.set(h, s); } setVisit(m); });
    return () => { off = true; };
  }, [c]);
  const day = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long", year: "numeric" }), hn = (n: number) => tk(`house.${n}` as "house.1"), sign = (n: number) => SIGNS[(c!.first + n - 1) % 12]!;
  const one = (n: number) => { const r = RULES[sign(n)], at = houseOf(c!.first, c!.lon[r]), v = visit.get(n); return (
    <div className="max-w-2xl">
      <p className="text-[16px] text-gold">{tk("houseN", { n })}</p>
      <h3 className="mt-1 font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-tight first-letter:uppercase">{hn(n)}</h3>
      <p className="mt-4 text-[18.5px] leading-relaxed">{t(`calm.${n}` as "calm.1")}</p>
      <div className={cn("mt-6 flex items-start gap-4 border-t pt-6", line)}><PlanetDot body={r} /><p className="min-w-0 text-[17px] leading-relaxed"><span className="block text-gold">{t("keys", { planet: tk(`planet.${r}`), n: at })}</span>{t("road", { via: t(`via.${at}` as "via.1") })}</p></div>
      {v && <p className="mt-5 text-[16.5px] leading-relaxed opacity-80">{v.from.getTime() <= Date.now() ? t("venusNow", { to: day(v.to) }) : t("venus", { from: day(v.from), to: day(v.to) })}</p>}
    </div>); };
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#16304a" art={<HousesRing first={c?.first ?? 0} bodies={c ? TEN.map((x) => ({ body: x, lon: c.lon[x] })) : []} on={sel || undefined} lit={my?.empty} pick={my ? (n) => { if (my.empty.includes(n)) setSel(n); else document.getElementById(`house-${n}`)?.scrollIntoView({ block: "center", behavior: "smooth" }); } : undefined} label={tk("ring")} name={(n) => `${tk("houseN", { n })}: ${hn(n)}`} />}>
        {c && my && <>
          <p className="mt-4 font-display text-[clamp(2.3rem,7vw,4rem)] leading-[0.98] text-balance">{t("count", { n: my.empty.length })}</p>
          <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-[#E8CB8F]">{t("usual")}</p>
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/65">{tk(c.asc === null ? "fromSun" : "fromAsc")}</p>
          {c.asc === null && <button type="button" onClick={() => b.setEdit(true)} className={cn(GOLD_BTN, "mt-5")}>{tk("addTime")}</button>}
        </>}
      </Night>
      {c && my && sel > 0 && <section>
        <div role="group" aria-label={t("title")} className="hov-noscrollbar hov-bleed hov-x flex gap-2.5 overflow-x-auto pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{my.empty.map((n) => <button key={n} type="button" aria-pressed={sel === n} onClick={() => setSel(n)} className={cn("min-h-12 shrink-0 rounded-full border px-5 text-[16.5px] transition-colors", sel === n ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{n}. <span className="inline-block first-letter:uppercase">{hn(n)}</span></button>)}</div>
        <div key={sel} className="mt-10">{one(sel)}</div>
      </section>}
      {c && my && <section><h2 className={H2}>{t("fullT")}</h2><p className="mt-4 text-[17px] opacity-80">{t("fullX")}</p>
        <ul className={cn("mt-7 border-b", line)}>{my.taken.map((n) => <li key={n} id={`house-${n}`} className={cn("grid items-center gap-x-8 gap-y-3 border-t py-5 sm:grid-cols-[minmax(0,1fr)_auto]", line)}><div><p className="font-display text-xl leading-tight first-letter:uppercase">{hn(n)}</p><p className="text-[15.5px] opacity-70">{tk("houseN", { n })}, {signs[sign(n)]}</p></div><ul className="flex flex-wrap gap-x-5 gap-y-2">{my.full.get(n)!.map((x) => <li key={x} className="flex items-center gap-2.5 text-[16px]"><PlanetDot body={x} className="h-9 w-9 text-[17px]" />{tk(`planet.${x}`)}</li>)}</ul></li>)}</ul></section>}
      <section><h2 className={H2}>{t("whyT")}</h2><div className={cn("mt-7 border-b", line)}>{(["1", "2"] as const).map((k) => <details key={k} className={cn("group border-t", line)}><summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1 font-display text-xl leading-snug">{t(`q${k}`)}</span><Icon name="arrow" className="h-4 w-4 shrink-0 rotate-90 opacity-60 transition-transform group-open:-rotate-90" /></summary><p className="max-w-2xl pb-7 text-[17px] leading-relaxed opacity-85">{t(`a${k}`)}</p></details>)}</div></section>
    </div>
  );
}
