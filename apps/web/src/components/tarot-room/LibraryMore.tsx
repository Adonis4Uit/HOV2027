"use client";
// Three more parts of the tarot library (N88): the line of the history (E52), three schools for each Arcanum (E51), the dictionary of situations (E53).
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { MiniCard } from "@/components/mine/kit";
import { useFullDeck } from "@/components/tarot/useFullDeck";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { RANKS, SUITS } from "@/lib/minor";
import { pickLang } from "@/lib/tarot";

const cardPath = (n: number) => (n <= 22 ? `/tarot/${n}` : `/tarot/${SUITS[Math.floor((n - 23) / 14)]}-${RANKS[(n - 23) % 14]}`);
const ROUND = "grid h-14 w-14 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-35";

/** The history as a line to scroll sideways: with the finger, the wheel, the arrows or the years. */
export function HistoryLine({ list }: { list: { year: string; title: string; text: string; card: number }[] }) {
  const t = useTranslations("TarotRoom.lib"), box = useRef<HTMLOListElement>(null), years = useRef<HTMLDivElement>(null), [at, setAt] = useState(0);
  const go = useCallback((i: number) => { const b = box.current, li = b?.children[Math.max(0, Math.min(list.length - 1, i))] as HTMLElement | undefined; if (b && li) b.scrollTo({ left: li.offsetLeft - (b.children[0] as HTMLElement).offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [list.length]);
  useEffect(() => {
    const b = box.current; if (!b) return; let f = 0;
    const see = () => { cancelAnimationFrame(f); f = requestAnimationFrame(() => {
      const kids = [...b.children] as HTMLElement[], x0 = kids[0]!.offsetLeft, end = b.scrollLeft + b.clientWidth >= b.scrollWidth - 4;
      // The first stop entirely in sight; at the very end of the line, the last one.
      setAt(end && b.scrollLeft > 4 ? kids.length - 1 : Math.max(0, kids.findIndex((k) => k.offsetLeft - x0 >= b.scrollLeft - 24)));
    }); };
    b.addEventListener("scroll", see, { passive: true }); return () => { cancelAnimationFrame(f); b.removeEventListener("scroll", see); };
  }, []);
  // The year in use stays in sight in its own row, without moving the page.
  useEffect(() => { const r = years.current, k = r?.children[at] as HTMLElement | undefined; if (r && k) r.scrollTo({ left: k.offsetLeft - r.offsetLeft - (r.clientWidth - k.offsetWidth) / 2, behavior: "smooth" }); }, [at]);
  return (
    <div className="mt-8">
      <div className="flex items-center gap-5">
        <div ref={years} data-no-hint className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">{list.map((h, i) => <button key={h.title} type="button" aria-current={i === at} onClick={() => go(i)} className={cn("min-h-12 shrink-0 rounded-full px-4 text-[16px] whitespace-nowrap transition-colors", i === at ? "bg-[#C9A46A] text-[#1A0A14]" : "text-[#F3E9DD]/75 hover:text-[#F3E9DD]")}>{h.year}</button>)}</div>
        <div className="hidden gap-2.5 sm:flex">{([[-1, "back"], [1, "next"]] as const).map(([d, k]) => <button key={k} type="button" aria-label={t(k)} disabled={d < 0 ? at === 0 : at === list.length - 1} onClick={() => go(at + d)} className={cn(ROUND, "border-white/35 hover:border-[#C9A46A] hover:text-[#E3C98F]")}><Icon name="arrow" className={cn("h-5 w-5", d < 0 && "rotate-180")} /></button>)}</div>
      </div>
      <ol ref={box} data-no-hint tabIndex={0} aria-label={t("history")} className="relative mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-6 outline-none [scrollbar-color:#C9A46A_transparent] [scrollbar-width:thin] focus-visible:ring-1 focus-visible:ring-[#C9A46A] sm:gap-8">
        {list.map((h, i) => (
          <li key={h.title} className="relative w-[min(84%,25rem)] shrink-0 snap-start pt-9">
            <span aria-hidden className={cn("absolute top-[7px] left-0 h-px bg-[#C9A46A]/55", i === list.length - 1 ? "w-0" : "-right-5 sm:-right-8")} />
            <span aria-hidden className={cn("absolute top-0 left-0 h-[15px] w-[15px] rounded-full border-2 border-[#C9A46A] transition-colors", i <= at ? "bg-[#C9A46A]" : "bg-[#21101c]")} />
            <div className="grid grid-cols-[minmax(0,1fr)_84px] items-start gap-5"><div className="min-w-0"><p className="font-display text-[1.5rem] leading-tight text-[#E3C98F]">{h.year}</p><h3 className="mt-2 font-display text-[1.75rem] leading-[1.08] text-balance">{h.title}</h3></div><MiniCard c={{ n: h.card }} alt={false} sizes="100px" /></div>
            <p className="mt-5 text-[17px] leading-relaxed text-white/85">{h.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One Arcanum read by Marseilles, by the English deck of 1909 and by House of Venus. */
export function Schools({ list, app }: { list: { fr: string; en?: number; m: string; e: string }[]; app?: boolean }) {
  const t = useTranslations("TarotRoom.lib"), lang = pickLang(useLocale()), { arcana, arcanum } = useOracle(), [n, setN] = useState(6), s = list[n - 1]!, a = arcanum(n), line = app ? "border-white/18" : "border-hairline";
  const num = n === 22 ? t("noNumber") : t("num", { n }), col = [
    { k: "m", head: t("marseille"), sub: `${s.fr} · ${num}`, text: s.m }, { k: "e", head: t("english"), sub: `${arcana[n - 1]!.name[lang]} · ${t("num", { n: s.en ?? n })}`, text: s.e }, { k: "v", head: "House of Venus", sub: `${a.title[lang]} · ${t("num", { n })}`, text: a.style[lang] },
  ];
  const step = (d: number) => setN(((n - 1 + d + 22) % 22) + 1);
  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[13rem] lg:mx-0 lg:max-w-none">
        <MiniCard c={{ n }} sizes="280px" className="rounded-[14px]" />
        <div className="mt-5 flex items-center justify-between gap-3">
          <button type="button" aria-label={t("back")} onClick={() => step(-1)} className={cn(ROUND, line, "hover:border-gold")}><Icon name="arrow" className="h-5 w-5 rotate-180" /></button>
          <span className="text-[16px] whitespace-nowrap opacity-70">{n} / 22</span>
          <button type="button" aria-label={t("next")} onClick={() => step(1)} className={cn(ROUND, line, "hover:border-gold")}><Icon name="arrow" className="h-5 w-5" /></button>
        </div>
      </div>
      <div className="min-w-0">
        <label className="block max-w-sm"><span className="sr-only">{t("pick")}</span><select value={n} onChange={(e) => setN(Number(e.target.value))} className={cn("h-14 w-full rounded-full border bg-transparent px-5 text-[17px]", line, app && "[&>option]:text-black")}>{arcana.map((x) => <option key={x.n} value={x.n}>{x.n}. {x.name[lang]}</option>)}</select></label>
        <div key={n} aria-live="polite" className="hov-rise mt-6">{col.map((c) => <article key={c.k} className={cn("grid gap-x-10 gap-y-2 border-t py-6 md:grid-cols-[14rem_minmax(0,1fr)]", line)}><div><h3 className="font-display text-[1.6rem] leading-tight">{c.head}</h3><p className="mt-1.5 text-[16px] leading-snug opacity-70">{c.sub}</p></div><p className="text-[17.5px] leading-relaxed">{c.text}</p></article>)}</div>
        <Link href={app ? "/hovapp/library#dome" : `/tarot/${n}`} className="mt-1 inline-flex min-h-12 items-center text-[17px] underline decoration-[#C9A46A] underline-offset-[7px] hover:text-gold">{t("open")}</Link>
      </div>
    </div>
  );
}

type Sit = { id: string; name: string; look: string; do: string; cards: { n: number; text: string }[] };
/** What is happening: the cards that talk about it and what they advise. */
export function Situations({ list, app }: { list: Sit[]; app?: boolean }) {
  const t = useTranslations("TarotRoom.lib"), lang = pickLang(useLocale()), { arcanum, load } = useFullDeck(lang), [q, setQ] = useState(""), [id, setId] = useState(list[0]!.id), art = useRef<HTMLElement>(null), line = app ? "border-white/18" : "border-hairline";
  const found = useMemo(() => { const f = q.trim() ? finder(q) : null; return f ? list.filter((s) => f(`${s.name} ${s.look} ${s.cards.map((c) => c.text.split(":")[0]).join(" ")}`)) : list; }, [q, list]);
  const s = found.find((x) => x.id === id) ?? found[0];
  useEffect(() => { void load(); }, [load]);
  const pick = (x: string) => { setId(x); if (matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => art.current?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  return (
    <div className="space-y-9 md:space-y-11">
      <div>
        <label className="block max-w-md"><span className="sr-only">{t("find")}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find")} className={cn("h-14 w-full rounded-full border bg-transparent px-6 text-[17px] outline-none placeholder:opacity-60 focus:border-[#C9A46A]", line)} /></label>
        <div className="mt-5 flex flex-wrap gap-2.5">{found.map((x) => <button key={x.id} type="button" aria-pressed={x.id === s?.id} onClick={() => pick(x.id)} className={cn("min-h-12 rounded-full border px-4.5 text-left text-[16.5px] leading-tight transition-colors", x.id === s?.id ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : cn(line, "hover:border-gold"))}>{x.name}</button>)}</div>
        {!found.length && <p className="mt-2 text-[17px] leading-relaxed">{t("noFind")}</p>}
      </div>
      {s && <article ref={art} key={s.id} className="hov-rise scroll-mt-32 rounded-[26px] bg-[#21101c] p-6 text-[#F3E9DD] sm:p-9 lg:p-12">
        <h3 className="font-display text-[clamp(1.9rem,4.4vw,2.9rem)] leading-[1.04] text-balance">{s.name}</h3>
        <ul className="mt-6 grid gap-x-10 lg:mt-8 lg:grid-cols-3">{s.cards.map((c) => { const i = c.text.indexOf(":"), rest = c.text.slice(i + 1).trim(), mini = <MiniCard c={c} alt={false} sizes="140px" />, name = arcanum(c.n).title[lang]; return (
          <li key={c.n} className="grid grid-cols-[76px_minmax(0,1fr)] gap-5 border-t border-white/15 py-5 sm:grid-cols-[96px_minmax(0,1fr)] lg:block lg:border-0 lg:py-0"><span className="block lg:w-[128px]">
            {app ? mini : <Link href={cardPath(c.n)} aria-label={name}>{mini}</Link>}</span>
            <div className="min-w-0 self-center lg:mt-5"><h4 className="font-display text-[1.45rem] leading-tight text-[#E3C98F]">{c.text.slice(0, i)}</h4><p className="mt-1.5 text-[17px] leading-relaxed text-white/88">{rest.charAt(0).toLocaleUpperCase(lang) + rest.slice(1)}</p></div>
          </li>); })}</ul>
        <div className="mt-2 rounded-[18px] lg:mt-10 bg-[#F3E9DD] p-5 text-[#21101c] sm:p-6"><h4 className="text-[16px] opacity-75">{t("doIt")}</h4><p className="mt-1.5 font-display text-[1.45rem] leading-snug">{s.do}</p></div>
      </article>}
    </div>
  );
}
