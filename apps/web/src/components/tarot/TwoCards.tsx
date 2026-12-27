"use client";
// Idea 57 (22/12): what two arcana say together. The first is the moment, the second the answer; their numbers, added as in the
// Matrix, give a third card. The order counts. Site (/tarot#two) and HOV APP (Oracle).
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { DeckFace } from "@/components/matrix/DeckBits";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { arcana as fold } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

export function TwoCards() {
  const t = useTranslations("TwoCards");
  const { arcana, arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const [pair, setPair] = useState<[number, number]>([17, 6]);
  const [slot, setSlot] = useState<0 | 1>(0);
  const strip = useRef<HTMLUListElement>(null);
  const a = arcanum(pair[0]), b = arcanum(pair[1]), c = arcanum(fold(pair[0] + pair[1]));
  const put = (n: number) => { setPair((p) => (slot === 0 ? [n, p[1]] : [p[0], n])); setSlot((s) => (s === 0 ? 1 : 0)); };
  const draw = () => { const x = 1 + Math.floor(Math.random() * 22); let y = x; while (y === x) y = 1 + Math.floor(Math.random() * 22); setPair([x, y]); setSlot(0); };
  // The strip follows the slot being filled, without moving the page.
  useEffect(() => {
    const ul = strip.current, li = ul?.children[pair[slot] - 1] as HTMLElement | undefined;
    if (ul && li) ul.scrollTo({ left: li.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2, behavior: "smooth" });
  }, [slot, pair]);
  const palette = [...new Set([...a.palette, ...b.palette])];
  const btn = "min-h-12 rounded-full border border-hairline px-6 text-[14px] transition-colors hover:border-gold";
  const face = (i: 0 | 1) => {
    const x = i === 0 ? a : b;
    return (
      <button type="button" aria-pressed={slot === i} onClick={() => setSlot(i)} className="group min-w-0 text-center">
        <span className="block text-[13px] text-muted">{t(i === 0 ? "first" : "second")}</span>
        <span key={x.n} className={cn("relative mt-2 block aspect-[2/3] animate-[hov-pop_.45s_both] overflow-hidden rounded-xl shadow-[0_24px_50px_-28px_rgba(0,0,0,.7)] ring-2 transition-shadow", slot === i ? "ring-gold" : "ring-hairline group-hover:ring-gold/60")}><DeckFace n={x.n} sizes="(min-width:1024px) 220px, 34vw" /></span>
        <span className="mt-2 block font-display text-lg leading-tight sm:text-xl"><CardName t={x.full[lang]} /></span>
      </button>
    );
  };
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-12">
        <div className="grid grid-cols-[1fr_auto_1fr_auto_.72fr] items-center gap-2 sm:gap-3">
          {face(0)}
          <span aria-hidden className="font-display text-2xl text-gold">+</span>
          {face(1)}
          <span aria-hidden className="font-display text-2xl text-gold">=</span>
          <div className="min-w-0 text-center">
            <span className="block text-[13px] text-muted">{t("third")}</span>
            <span key={c.n} className="relative mt-2 block aspect-[2/3] animate-[hov-fade-in_.9s_.25s_both] overflow-hidden rounded-lg ring-1 ring-gold/70 shadow-[0_0_34px_-6px_rgba(198,161,91,.6)]"><DeckFace n={c.n} sizes="(min-width:1024px) 150px, 24vw" /></span>
            <span className="mt-2 block text-[13px] leading-tight sm:text-[15px]"><CardName t={c.full[lang]} /></span>
          </div>
        </div>
        <article aria-live="polite" className="self-center border-l-2 border-gold/60 pl-5 md:pl-8">
          <p className="text-[13px] text-gold">{t("reading")}</p>
          <div key={pair.join("-")} className="animate-[hov-fade-in_.6s_both]">
            <p className="mt-2 font-display text-[clamp(1.5rem,2.6vw,2.2rem)] leading-snug">{t(`a.${a.n}` as "a.1")} {t(`b.${b.n}` as "b.1")}</p>
            <p className="mt-4 text-[16px] leading-relaxed">{a.n === b.n ? t("twice") : t("born", { name: c.full[lang] })}</p>
            <p className="mt-2 text-[14px] text-muted">{c.keywords[lang].join(" · ")}</p>
            <p className="mt-5 text-[13px] text-muted">{t("look")}</p>
            <div className="mt-2 flex h-9 max-w-xs overflow-hidden rounded-full ring-1 ring-hairline">{palette.map((x) => <span key={x} className="flex-1" style={{ background: x }} />)}</div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={draw} className="min-h-12 rounded-full bg-ink px-6 text-[14px] text-bg transition-colors hover:bg-plum hover:text-white">{t("draw")}</button>
            <button type="button" onClick={() => setPair(([x, y]) => [y, x])} className={btn}>{t("swap")}</button>
          </div>
        </article>
      </div>
      <p className="mt-8 text-[14px]">{t("pick", { w: t(slot === 0 ? "first" : "second").toLowerCase() })}</p>
      <ul ref={strip} aria-label={t("strip")} className="relative mt-3 flex gap-2 hov-noscrollbar overflow-x-auto pb-3">
        {arcana.map((x) => (
          <li key={x.n} className="w-[66px] shrink-0">
            <button type="button" onClick={() => put(x.n)} aria-label={x.full[lang]} aria-pressed={pair[slot] === x.n} className="block w-full">
              <span className={cn("relative block aspect-[2/3] overflow-hidden rounded-md ring-1 transition", pair[slot] === x.n ? "ring-2 ring-gold" : "opacity-80 ring-hairline hover:opacity-100")}><DeckFace n={x.n} sizes="66px" /></span>
              <span className="mt-1 block font-mono text-[12px] text-muted">{x.mark ?? x.numeral}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[13px] text-muted">{t("order")}</p>
    </div>
  );
}
