"use client";
// Idea 26 of N48: the question before the cards. While she writes, four points light up; when one does not, we say why and offer three questions
// on the same subject. Only words are looked at, in the browser (lib/right-question.ts). Kept in memory: «keep the reading» finds it again.
import { useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useId } from "react";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { setQuestion, useQuestion } from "@/lib/my-question";
import { listen, POINTS } from "@/lib/right-question";
import { pickLang } from "@/lib/tarot";
import { H2, lineOf } from "./kit";

/** The hints alone, under any field where somebody writes a question. */
export function QuestionHints({ q, onUse, app, className }: { q: string; onUse: (q: string) => void; app?: boolean; className?: string }) {
  const t = useTranslations("RightQuestion"), lang = pickLang(useLocale()), s = listen(useDeferredValue(q), lang), first = POINTS.find((p) => s.bad[p]), why = first ? s.bad[first] : undefined, line = lineOf(app);
  if (q.trim().length < 4) return null;
  return (
    <div className={className} aria-live="polite">
      <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
        {POINTS.map((p) => <li key={p} className={cn("flex items-center gap-3 text-[16px] transition-opacity", s.bad[p] ? "opacity-60" : "opacity-100")}><span aria-hidden className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors", s.bad[p] ? line : "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]")}>{!s.bad[p] && <Icon name="check" className="h-3.5 w-3.5" />}</span>{t(`points.${p}`)}</li>)}
      </ul>
      {why ? <>
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed">{t(`why.${why}`)}</p>
        <p className="mt-6 text-[15px] opacity-75">{t("try")}</p>
        <ul className={cn("mt-1 border-b", line)}>{(t.raw(`s.${s.topic}`) as string[]).map((x) => <li key={x} className={cn("border-t", line)}><button type="button" aria-label={t("use", { q: x })} onClick={() => onUse(x)} className="group flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left font-display text-[1.3rem] leading-snug transition-colors hover:text-gold">{x}<Icon name="arrow" className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-1" /></button></li>)}</ul>
      </> : <p className="mt-6 max-w-xl font-display text-[1.45rem] leading-snug text-gold">{t("ready")}</p>}
    </div>
  );
}

export function RightQuestion({ app, to = "#table" }: { app?: boolean; /** Where the cards are on this page. */ to?: string }) {
  const t = useTranslations("RightQuestion"), q = useQuestion(), id = useId(), on = useFeature("rightQuestion");
  if (!on) return null;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <div>
        <h2 className={H2}>{t("title")}</h2>
        <p className="mt-5 max-w-lg text-[17px] leading-relaxed opacity-85">{t("lead")}</p>
      </div>
      <div className="min-w-0">
        <label htmlFor={id} className="block text-[15px] opacity-75">{t("label")}</label>
        <textarea id={id} rows={2} value={q} maxLength={240} placeholder={t("ph")} onChange={(e) => setQuestion(e.target.value.replace(/\n/g, " "))} className={cn("mt-2 block w-full resize-none border-b-2 bg-transparent pb-3 font-display text-[clamp(1.6rem,4.6vw,2.3rem)] leading-tight outline-none placeholder:text-current placeholder:opacity-40 focus:border-[#C9A46A]", app ? "border-white/25" : "border-ink/25")} />
        <QuestionHints q={q} onUse={setQuestion} app={app} className="mt-7" />
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 text-[16px]">
          {q.trim().length > 3 && <a href={to} className="inline-flex min-h-12 items-center gap-2.5 underline underline-offset-[6px] hover:text-gold">{t("go")}<Icon name="arrow" className="h-4 w-4 rotate-90" /></a>}
          {q && <button type="button" onClick={() => setQuestion("")} className="min-h-12 opacity-75 hover:opacity-100">{t("clear")}</button>}
        </div>
        <p className="mt-3 text-[14.5px] opacity-65">{t("local")}</p>
      </div>
    </div>
  );
}
