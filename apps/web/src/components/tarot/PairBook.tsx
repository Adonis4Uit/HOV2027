"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { DeckFace } from "@/components/matrix/DeckBits";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Opening } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { pickLang } from "@/lib/tarot";

export const pairKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
const ALL = Array.from({ length: 22 }, (_, i) => i + 1);

/** H9 (switch «pairPages»): the book of the pairs. Pick a card and read what it says beside each of the other twenty-one; every pair has a page of its own. */
export function PairBook({ pairs, app }: { pairs: Record<string, string>; app?: boolean }) {
  const t = useTranslations("PairPages"), lang = pickLang(useLocale()), { arcana } = useOracle(), [n, setN] = useState(6), [q, setQ] = useState(""), strip = useRef<HTMLUListElement>(null), first = useRef(true), base = app ? "/hovapp/pairs" : "/tarot/pairs";
  useEffect(() => { const c = Number(new URLSearchParams(window.location.search).get("card")); if (c >= 1 && c <= 22) setN(c); }, []);
  useEffect(() => { const ul = strip.current, li = ul?.children[n - 1] as HTMLElement | undefined; if (ul && li) ul.scrollTo({ left: li.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2, behavior: first.current ? "instant" : "smooth" }); first.current = false; }, [n]);
  const name = (x: number) => arcana[x - 1]!.full[lang], hit = useMemo(() => (q.trim() ? finder(q) : null), [q]);
  const list = hit ? Object.keys(pairs).map((k) => k.split("-").map(Number) as [number, number]).filter(([a, b]) => hit(`${name(a)} ${name(b)} ${pairs[pairKey(a, b)]}`)).slice(0, 40) : ALL.filter((x) => x !== n).map((x) => [n, x] as [number, number]);
  return (
    <div>
      <Opening pic="tile.pairs" title={t("title")} lead={t("lead")} glow="#3a1230">
        <label className="mt-8 block max-w-md text-[15.5px] text-white/75">{t("find")}<input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("findP")} className="mt-2 block h-14 w-full rounded-xl border border-white/25 bg-white/[0.04] px-4 text-[17px] text-white outline-none focus:border-[#C9A46A]" /></label>
      </Opening>
      {!hit && <><h2 className="mt-14 font-display text-[clamp(2rem,4.6vw,3.2rem)] leading-tight">{t("pick")}</h2>
        <ul ref={strip} className="hov-scroll-x mt-6 flex gap-3 pb-3">{ALL.map((x) => <li key={x} className="w-[76px] shrink-0 sm:w-[92px]"><button type="button" aria-pressed={n === x} aria-label={name(x)} onClick={() => setN(x)} className={cn("relative block aspect-[2/3] w-full overflow-hidden rounded-[9px] ring-1 transition duration-300", n === x ? "ring-2 ring-gold ring-offset-2 ring-offset-transparent" : "opacity-60 ring-current/20 hover:opacity-100")}><DeckFace n={x} sizes="100px" /></button></li>)}</ul></>}
      <h2 aria-live="polite" className="mt-12 font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-tight text-balance">{hit ? t("found", { n: list.length }) : t("beside", { name: name(n) })}</h2>
      <ul className="mt-7 grid gap-x-10 md:grid-cols-2">{list.map(([a, b]) => (
        <li key={pairKey(a, b)} className="border-t border-current/15"><Link href={`${base}/${pairKey(a, b)}`} className="group grid grid-cols-[104px_minmax(0,1fr)] items-center gap-5 py-6 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-7">
          <span aria-hidden className="flex">{[a, b].map((x, i) => <span key={x} className={cn("relative block aspect-[2/3] w-[58%] shrink-0 overflow-hidden rounded-[7px] shadow-[0_10px_22px_-12px_rgba(0,0,0,.7)] ring-1 ring-[#C9A46A]/40 transition-transform duration-500", i > 0 && "-ml-[16%] translate-y-2 group-hover:translate-x-1.5")}><DeckFace n={x} sizes="80px" /></span>)}</span>
          <span className="min-w-0"><span className="block font-display text-[1.35rem] leading-tight group-hover:text-gold">{hit ? `${name(a)} · ${name(b)}` : name(b)}</span><span className="mt-2 block text-[16.5px] leading-relaxed opacity-85">{pairs[pairKey(a, b)]}</span></span></Link></li>))}</ul>
      {hit && !list.length && <p className="mt-4 text-[17px] opacity-75">{t("none")}</p>}
    </div>
  );
}
