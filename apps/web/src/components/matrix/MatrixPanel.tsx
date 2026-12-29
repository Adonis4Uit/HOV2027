"use client";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { PrintButton } from "@/components/ui/PrintButton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Matrix, MatrixPointKey } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { LookOf } from "@/components/arcstyle/LookOf";
import { PersonSpeech } from "@/components/arcstyle/PersonSpeech";
import { ArcanumCard } from "./ArcanumCard";
import { matrixPro, type ProKey } from "@/lib/matrix-pro";
import { BASIC, MatrixMap } from "./MatrixFull";
import { WhereFrom } from "./WhereFrom";
import { useOracle } from "./OracleProvider";
import { PointText, SideSwitch, useArcName, useSide } from "./Side";

export const ALL_POINTS: MatrixPointKey[] = ["core", "personality", "talent", "material", "karmic", "love", "money", "fatherAncestry", "motherAncestry", "fatherKarma", "motherKarma"];
const NONE = new Set<MatrixPointKey>();

/** The Matrix with its points: tap a number and read the arcanum, for life or for clothes (N92). Used by /matrix and by the account. */
export function MatrixPanel({ date, m, sel: outer, onSel, locked = NONE, app, print = true, className }: { date: string; m: Matrix; sel?: MatrixPointKey; onSel?: (k: MatrixPointKey) => void; locked?: Set<MatrixPointKey>; app?: boolean; print?: boolean; className?: string }) {
  const t = useTranslations("Matrix"), { arcanum } = useOracle(), lang = pickLang(useLocale()), { side } = useSide(), name = useArcName(), [own, setOwn] = useState<MatrixPointKey>("core"), sel = outer ?? own;
  // On a phone the arcanum is under the drawing: a tap brings it into sight.
  const box = useRef<HTMLDivElement>(null), show = (k: MatrixPointKey) => { setOwn(k); onSel?.(k); window.setTimeout(() => { const r = box.current?.getBoundingClientRect(); if (r && (r.top > window.innerHeight * 0.6 || r.bottom < 120)) box.current!.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, 60); };
  // F31: the calculation of the number, and the points it lights up.
  const pro = useMemo(() => matrixPro(date), [date]), [lit, setLit] = useState<ProKey[]>([]), at = (Object.keys(BASIC) as ProKey[]).find((k) => BASIC[k] === sel);
  const card = arcanum(m[sel]), other = card[side === "couture" ? "name" : "title"][lang], couture = side === "couture";
  const soft = app ? "opacity-75" : "text-muted", gold = app ? "text-[color:var(--app-gold)]" : "text-gold";
  return (
    <div className={className}>
      <SideSwitch app={app} className="mb-9" />
      <div className={cn("grid grid-cols-1 items-start gap-12", !app && "lg:grid-cols-[1.1fr_1fr] lg:gap-y-8")}>
        <div className="min-w-0"><MatrixMap date={date} m={m} selected={sel} onSelect={show} locked={locked} lit={lit} /></div>
        <div className={cn("order-3 flex min-w-0 flex-col items-center", !app && "lg:col-start-1")}>
          <div className="flex flex-wrap justify-center gap-2">
            {ALL_POINTS.map((k) => (
              <button key={k} type="button" aria-pressed={sel === k} onClick={() => show(k)} className={cn("flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] transition-colors", sel === k ? (app ? "border-[color:var(--app-gold)] bg-white/10" : "border-gold bg-gold/10") : app ? "border-white/20" : "border-hairline text-muted hover:text-ink")}>
                {locked.has(k) && <Icon name="lock" className={cn("h-3.5 w-3.5", gold)} />}
                {t(`points.${k}.title`)} <span className={cn("font-display text-[1.15rem]", !app && "text-ink")}>{m[k]}</span>
              </button>
            ))}
          </div>
          {print && <PrintButton className="mt-6" />}
        </div>
        <div ref={box} className={cn("order-2 grid min-w-0 scroll-mt-[calc(var(--hov-header-h)+5rem)] grid-cols-1 gap-8 sm:grid-cols-[200px_minmax(0,1fr)]", !app && "lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1")} key={`${sel}${side}`} aria-live="polite">
          <ArcanumCard a={card} lang={lang} className="hov-rise mx-auto w-[200px] sm:mx-0" sizes="200px" />
          <div className="hov-rise min-w-0 [animation-delay:120ms]">
            <p className={cn("text-[16px]", gold)}>{t(`points.${sel}.title`)}</p>
            <h2 className="mt-2 font-display text-[clamp(1.9rem,5.4vw,2.5rem)] leading-[1.04] text-balance">{card.numeral} · {name(m[sel])}</h2>
            {other !== name(m[sel]) && <p className={cn("mt-2 font-display text-lg italic", soft)}>{other}</p>}
            <p className={cn("mt-4 text-[16px] leading-relaxed", soft)}>{t(couture ? `points.${sel}.wear` : `points.${sel}.text`)}</p>
            {at && !locked.has(sel) && <WhereFrom m={pro} k={at} date={date} app={app} onLight={setLit} onSel={(k) => BASIC[k] && show(BASIC[k]!)} can={(k) => !!BASIC[k]} className="mt-3" />}
            {locked.has(sel) ? (
              <div className="mt-8 rounded-2xl border border-gold/50 bg-gold/5 p-6">
                <p className="flex items-center gap-2 text-[15px] text-gold"><Icon name="lock" className="h-4 w-4" /> {t("lockedKicker")}</p>
                <p className="mt-3 font-display text-xl leading-snug">{t("lockedTitle")}</p>
                <Link href="/readings?kind=matrix#reading-matrix" className="mt-5 inline-flex min-h-12 items-center gap-3 rounded-full bg-ink px-6 text-[16px] text-bg hover:bg-plum">{t("unlock")} <Icon name="arrow" className="h-4 w-4" /></Link>
              </div>
            ) : <PointText n={m[sel]} k={sel} app={app} className="mt-6" />}
          </div>
        </div>
      </div>
      {!locked.has(sel) && <LookOf n={m[sel]} point={sel} app={app} className="mt-14 md:mt-20" />}
      <PersonSpeech date={date} app={app} className="mt-14 md:mt-20" />
    </div>
  );
}
