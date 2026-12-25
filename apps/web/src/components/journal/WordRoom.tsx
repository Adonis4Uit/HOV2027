"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PAPER, WhyDraw } from "./WhyDraw";

export type WordView = { k: string; w: string; m: string; s: string; l: string };

/** /journal/words (C37): the word of the week on the stage, all the others below; #tweed opens a word. */
export function WordRoom({ items, week, shop }: { items: WordView[]; week: string; /** The words that find something in the shop today. */ shop: string[] }) {
  const t = useTranslations("WordWhy"), top = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(week), i = Math.max(0, items.findIndex((x) => x.k === at)), it = items[i]!, next = items[(i + 1) % items.length]!;
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); if (items.some((x) => x.k === h)) setAt(h); };
    read(); addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, [items]);
  const open = useCallback((k: string) => {
    setAt(k); history.replaceState(history.state, "", `#${k}`);
    const y = top.current?.getBoundingClientRect().top ?? 0;
    if (y < 60) top.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);
  return (
    <>
      <div ref={top} className="grid scroll-mt-28 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
        <div className={cn("overflow-hidden rounded-[26px] p-6 sm:p-10", PAPER)}><div className="mx-auto aspect-[4/5] max-h-[520px] max-w-[416px]"><WhyDraw key={it.k} k={it.k} draw /></div></div>
        <article aria-live="polite" key={it.k} className="hov-fade">
          {it.k === week && <p className="text-[15px] text-plum dark:text-gold">{t("week")}</p>}
          <h2 className="mt-2 font-display text-[clamp(2.8rem,9vw,5.4rem)] leading-[0.95] break-words">{it.w}</h2>
          <p className="mt-4 max-w-xl font-display text-[1.5rem] leading-snug opacity-85">{it.m}</p>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed">{it.s}</p>
          <div className="mt-7 max-w-xl rounded-2xl border border-gold/45 bg-gold/[0.08] px-5 py-4"><p className="font-display text-xl">{t("look")}</p><p className="mt-1.5 text-[16px] leading-relaxed">{it.l}</p></div>
          <div className="mt-7 flex flex-wrap gap-3">
            {shop.includes(it.w) && <Link href={{ pathname: "/shop", query: { q: it.w } }} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-ink px-6 text-[15px] text-bg"><Icon name="search" className="h-[18px] w-[18px]" />{t("shop")}</Link>}
            <button type="button" onClick={() => open(next.k)} className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-current/30 px-6 text-[15px] transition-colors hover:border-gold">{t("next")}<Icon name="arrow" className="h-[18px] w-[18px]" /></button>
          </div>
        </article>
      </div>
      <h2 className="mt-20 font-display text-4xl leading-[1.05] md:mt-28 md:text-5xl">{t("all")}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {items.map((x) => (
          <li key={x.k}>
            <a href={`#${x.k}`} aria-current={x.k === it.k || undefined} onClick={(e) => { e.preventDefault(); open(x.k); }} className={cn("group flex h-full flex-col rounded-[20px] border p-3 transition-colors", x.k === it.k ? "border-gold bg-gold/[0.08]" : "border-hairline hover:border-gold/70")}>
              <span className={cn("block rounded-[13px] p-3", PAPER)}><span className="mx-auto block aspect-square max-w-[150px] transition-transform duration-500 group-hover:-translate-y-1"><WhyDraw k={x.k} /></span></span>
              <span className="mt-3 block px-1 font-display text-[1.3rem] leading-tight break-words hyphens-auto">{x.w}</span>
              {x.k === week && <span className="mt-0.5 block px-1 pb-1 text-[13px] text-plum dark:text-gold">{t("this")}</span>}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
