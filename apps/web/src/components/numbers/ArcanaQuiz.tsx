"use client";
/** «Which arcanum are you?»: 7 questions, each answer gives points to a few arcana; the winner opens its energy page. Texts: messages › ArcanaQuiz. */
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { pickLang } from "@/lib/tarot";

/** Question i, answer j → arcana that get a point. */
const MAP: number[][][] = [
  [[1, 7, 11], [2, 9, 18], [3, 6, 14], [10, 21, 22]],
  [[4, 8, 16], [5, 20, 9], [17, 19, 3], [12, 13, 18]],
  [[6, 15, 3], [2, 12, 14], [7, 11, 1], [22, 10, 21]],
  [[19, 17, 1], [9, 2, 5], [4, 8, 20], [13, 16, 12]],
  [[15, 3, 19], [8, 4, 5], [21, 10, 22], [14, 6, 2]],
  [[11, 7, 16], [18, 9, 13], [20, 5, 12], [17, 6, 19]],
  [[1, 4, 7], [2, 18, 12], [3, 14, 6], [22, 21, 10]],
];

export function ArcanaQuiz() {
  const t = useTranslations("ArcanaQuiz");
  const l = pickLang(useLocale());
  const { arcanum } = useOracle();
  const [step, setStep] = useState(-1);
  const [pts, setPts] = useState<number[]>(() => Array(23).fill(0));
  const pick = (j: number) => {
    const p = [...pts];
    MAP[step]![j]!.forEach((a, i) => { p[a]! += 3 - i; });
    setPts(p);
    setStep(step + 1);
  };
  const done = step >= MAP.length;
  const win = done ? pts.reduce((b, v, i) => (v > pts[b]! ? i : b), 1) : 0;
  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-hairline p-6 md:p-10">
      <p className="text-[11px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-tight">{t("title")}</h2>
      {step < 0 && (
        <>
          <p className="mt-3 text-muted">{t("lead")}</p>
          <button type="button" onClick={() => setStep(0)} className="mt-6 inline-flex min-h-12 items-center gap-2 bg-ink px-7 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("start")}<Icon name="arrow" className="h-4 w-4" /></button>
        </>
      )}
      {step >= 0 && !done && (
        <div key={step} className="mt-6 animate-[hov-fade-in_.4s_both]">
          <div className="mb-4 h-1 overflow-hidden rounded-full bg-ink/10"><div className="h-full bg-gold transition-all" style={{ width: `${(step / MAP.length) * 100}%` }} /></div>
          <p className="text-xs text-muted">{step + 1} / {MAP.length}</p>
          <p className="mt-2 font-display text-2xl leading-snug">{t(`q.${step}.q`)}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((j) => (
              <button key={j} type="button" onClick={() => pick(j)} className="min-h-14 rounded-xl border border-hairline px-4 py-3 text-left text-[15px] leading-snug transition hover:border-gold hover:bg-gold/5">{t(`q.${step}.a${j}`)}</button>
            ))}
          </div>
        </div>
      )}
      {done && (
        <div className="mt-6 grid animate-[hov-fade-in_.5s_both] items-center gap-6 sm:grid-cols-[160px_1fr]">
          <div className="relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-lg shadow-[0_24px_50px_-26px_rgba(0,0,0,.6)]">
            <CardImage src={arcanum(win).image} alt={arcanum(win).full[l]} sizes="160px" />
          </div>
          <div>
            <p className="text-[11px] tracking-[0.24em] text-muted uppercase">{t("you")}</p>
            <p className="mt-1 font-display text-3xl">{win} · <CardName t={arcanum(win).full[l]} /></p>
            <p className="mt-2 text-sm text-muted">{arcanum(win).keywords[l].join(" · ")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`/matrix/energy/${win}`} className="inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-[11px] tracking-[0.2em] text-bg uppercase">{t("read")}<Icon name="arrow" className="h-4 w-4" /></Link>
              <button type="button" onClick={() => { setPts(Array(23).fill(0)); setStep(0); }} className="inline-flex min-h-11 items-center border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase">{t("again")}</button>
            </div>
            <p className="mt-4 text-xs text-muted">{t("note")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
