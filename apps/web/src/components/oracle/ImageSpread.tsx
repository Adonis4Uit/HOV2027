"use client";
// D28 (switch «imageSpread»): a spread the other way round. Twelve cards face up without their names; three are chosen with the eyes
// (which you'd walk into, which bothers you, which you'd hang at home) and only then they speak. Texts: messages › ImageSpread.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { GOLD_BTN, H2, INPUT, lineOf, MiniCard, Opening } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

const mix = () => { const a = Array.from({ length: 22 }, (_, i) => i + 1); for (let i = 21; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const FIELD = ["w", "n", "h"] as const, LOOK = ["who", "thing", "colour", "back"] as const;

export function ImageSpread({ app }: { app?: boolean }) {
  const t = useTranslations("ImageSpread"), lang = pickLang(useLocale()), id = useId(), { arcanum } = useOracle(), line = lineOf(app), top = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(""), [deck, setDeck] = useState<number[]>([]), [page, setPage] = useState(0), [got, setGot] = useState<number[]>([]), [look, setLook] = useState<(typeof LOOK)[number] | "">("");
  const up = () => window.setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  useEffect(() => { if (got.length === 3) up(); }, [got.length]);
  const begin = () => { setDeck(mix()); setPage(0); setGot([]); setLook(""); track("imagespread.start"); up(); };
  // The second twelve start where the first ones ended and go round; what was already chosen never comes back.
  const shown = deck.length ? Array.from({ length: 12 }, (_, i) => deck[(page * 10 + i) % 22]!).filter((n) => !got.includes(n)) : [], step = got.length;
  const thread = got.length === 3 ? (got.every((n) => n <= 11) ? "threadLow" : got.every((n) => n > 11) ? "threadHigh" : "threadMix") : null;
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening pic="images" title={t("title")} lead={t("lead")} glow="#1f3a4a">
        <form onSubmit={(e) => { e.preventDefault(); begin(); }} className="mt-9 max-w-xl">
          <label htmlFor={id} className="text-[15px] text-white/80">{t("q")}</label>
          <input id={id} value={q} onChange={(e) => setQ(e.target.value.slice(0, 120))} placeholder={t("qPh")} autoComplete="off" className={INPUT} />
          <button type="submit" className={cn(GOLD_BTN, "mt-6")}>{t(deck.length ? "again" : "start")}</button>
        </form>
      </Opening>

      {deck.length > 0 && step < 3 && (
        <section ref={top} className="scroll-mt-28">
          <div aria-live="polite"><p className="text-[16px] opacity-75">{t("step", { n: step + 1 })}</p><h2 className={cn(H2, "mt-1")}>{t(`s${step + 1}` as "s1")}</h2></div>
          <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-5 lg:grid-cols-6">{shown.map((n, i) => (
            <li key={`${page}-${n}`} className="animate-[hov-fade_.7s_both]" style={{ animationDelay: `${i * 45}ms` }}>
              <button type="button" aria-label={t("pick", { n: i + 1 })} onClick={() => setGot([...got, n])} className="block w-full rounded-[8px] transition-transform duration-300 hover:-translate-y-1.5 active:scale-[0.97]"><MiniCard c={{ n }} sizes="(max-width: 640px) 32vw, 190px" alt={false} className="[&>span:not(:first-child)]:hidden" /></button>
            </li>))}</ul>
          <div className="mt-7 flex flex-wrap gap-x-8 gap-y-2"><button type="button" onClick={() => setPage((p) => p + 1)} className="inline-flex min-h-12 items-center gap-2.5 text-[17px] underline underline-offset-[6px] hover:text-gold">{t("other")}</button>{step > 0 && <button type="button" onClick={() => setGot(got.slice(0, -1))} className="min-h-12 text-[17px] underline underline-offset-[6px] opacity-80 hover:opacity-100">{t("undo")}</button>}</div>
        </section>)}

      {step === 3 && (
        <section ref={top} className="scroll-mt-28" aria-live="polite">
          <h2 className={H2}>{t("r")}</h2>{q.trim() && <p className="mt-3 text-[17px] opacity-80">«{q.trim()}»</p>}
          <ol className={cn("mt-8 border-b", line)}>{got.map((n, i) => (
            <li key={n} className={cn("grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-6 border-t py-7 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-10", line)}>
              <MiniCard c={{ n }} sizes="170px" />
              <div className="min-w-0"><p className="text-[16px] text-gold">{t(`r${i + 1}` as "r1")}</p><h3 className="font-display text-[clamp(1.6rem,4.6vw,2.4rem)] leading-tight"><CardName t={arcanum(n).full[lang]} /></h3><p className="mt-2.5 max-w-xl text-[17.5px] leading-relaxed opacity-90">{t(`c.${n}.${FIELD[i]!}` as "c.1.w")}</p>
                {!app && <Link href={`/tarot/${n}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-[16px] underline underline-offset-[6px] opacity-80 hover:text-gold hover:opacity-100">{t("open")}<Icon name="arrow" className="h-3.5 w-3.5" /></Link>}</div>
            </li>))}</ol>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
            <div><h3 id={`${id}l`} className="font-display text-[1.7rem] leading-tight">{t("look")}</h3>
              <div role="group" aria-labelledby={`${id}l`} className="mt-4 flex flex-wrap gap-2.5">{LOOK.map((k) => <button key={k} type="button" aria-pressed={look === k} onClick={() => setLook(k)} className={cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", look === k ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-current/25 hover:border-current")}>{t(`l.${k}`)}</button>)}</div>
              {look && <p className="mt-4 text-[17px] leading-relaxed opacity-90">{t(`lx.${look}`)}</p>}</div>
            <div><h3 className="font-display text-[1.7rem] leading-tight">{t("thread")}</h3><p className="mt-3 text-[17px] leading-relaxed opacity-90">{t(thread!)}</p><p className="mt-5 text-[15.5px] leading-relaxed opacity-70">{t("note")}</p></div>
          </div>
          <button type="button" onClick={begin} className={cn(GOLD_BTN, "mt-10")}>{t("again")}</button>
        </section>)}
    </div>
  );
}
