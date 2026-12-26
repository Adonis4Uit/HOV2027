"use client";
// N89 (switch «numberChart»), E81–E86, E89, E95, E96, E98: every number of a date and a name on one page, then how each is worked out, what they say to each
// other, the number that comes with age, the four tasks and the master numbers, first letter and vowel, two schools, work and money. Nothing is sent.
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GOLD_BTN, INPUT, Night, useBorn } from "@/components/cycles/kit";
import { Chapters } from "@/components/matrix-deep/bits";
import { useFeature } from "@/components/ui/SiteUi";
import type { NumTexts } from "@/lib/brain/number-deep";
import { numberSteps, type Step } from "@/lib/number-deep";
import type { Born } from "@/lib/born";
import { letters } from "@/lib/numerology";
import { track } from "@/lib/track";
import { usePlace, Web } from "./bits";
import { AgainPart, ElementsPart, FormsPart } from "./more";
import { AgePart, NamePart, PagePart, SchoolsPart, StepsPart, TalkPart, TasksPart, WorkPart } from "./parts";

const ALL = ["page", "steps", "talk", "again", "elements", "age", "tasks", "name", "forms", "schools", "work"] as const;
type Part = (typeof ALL)[number];
export type NumProps = { x: NumTexts; steps: Step[]; date: string; name: string; now: Date; born: Born | null; app?: boolean; ask: () => void };
const PARTS: Record<Part, (p: NumProps) => React.ReactNode> = { page: PagePart, steps: StepsPart, talk: TalkPart, again: AgainPart, elements: ElementsPart, forms: FormsPart, age: AgePart, tasks: TasksPart, name: NamePart, schools: SchoolsPart, work: WorkPart };

export function NumberChart({ texts, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberChart"), b = useBorn(), place = usePlace(), id = useId(), { profile } = useAuth(), [name, setName] = useState(""), [said, setSaid] = useState(""), [part, setPart] = useState<Part>("page"), [now, setNow] = useState<Date | null>(null), touched = useRef(false), field = useRef<HTMLInputElement>(null);
  // F41–F43: three chapters with a switch of their own.
  const off = { again: !useFeature("numberAgain"), forms: !useFeature("numberForms"), elements: !useFeature("numberElements") } as Partial<Record<Part, boolean>>, list = ALL.filter((k) => !off[k]);
  useEffect(() => { setNow(new Date()); const p = new URLSearchParams(location.search).get("part"); if (p && (ALL as readonly string[]).includes(p)) setPart(p as Part); }, []);
  // The name of her account, until she writes another. A name written here is not kept anywhere.
  const mine = profile?.full_name?.trim() ?? "";
  useEffect(() => { if (mine && !touched.current) { setName(mine); setSaid(mine); } }, [mine]);
  const date = b.born?.date ?? "", steps = useMemo(() => (date && now ? numberSteps(date, said, now) : null), [date, said, now]);
  const hook = { ...b, go: () => { touched.current = true; setSaid(name.trim()); b.go(); track("nchart.made"); } };
  const go = (k: Part) => { setPart(k); track(`nchart.${k}`); const u = new URL(location.href); u.searchParams.set("part", k); history.replaceState(history.state, "", u); };
  const ask = () => { b.setEdit(true); window.setTimeout(() => { field.current?.scrollIntoView({ behavior: "smooth", block: "center" }); field.current?.focus({ preventScroll: true }); }, 60); };
  const extra = <div><label htmlFor={`${id}n`} className="block text-[15px] text-white/75">{t("nameField")}</label><input ref={field} id={`${id}n`} value={name} maxLength={70} autoComplete="off" onChange={(e) => setName(e.target.value)} className={INPUT} /></div>;
  const cur = off[part] ? "page" : part, View = PARTS[cur];
  return (
    <div className="space-y-12 md:space-y-16">
      <Night b={hook} title={t("title")} lead={t("lead")} button={t("go")} dateOnly extra={extra} glow="#2b2a55" art={<div className="mx-auto w-full max-w-[380px]">{steps ? <Web steps={steps} label={(k) => place(k)} /> : <Web steps={numberSteps("1990-05-17", "Venus", new Date(2026, 5, 1))} />}</div>}>
        {steps ? <><p className="mt-2 font-display text-[clamp(2.4rem,7vw,4.2rem)] leading-[0.98] text-balance [overflow-wrap:anywhere]">{letters(said) ? said : t("yours")}</p><p className="mt-5 max-w-lg text-[18px] leading-relaxed text-white/85">{texts.n[steps[0]!.n]?.is}</p>{!letters(said) && !b.edit && <button type="button" onClick={ask} className={`${GOLD_BTN} mt-7`}>{t("addName")}</button>}</> : null}
      </Night>
      {steps && now && <div className="grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <Chapters list={list.map((k) => ({ k, name: t(`tab.${k}`) }))} now={cur} go={go} label={t("chapters")} app={app} />
        <div key={cur} className="hov-two-in min-w-0"><View x={texts} steps={steps} date={date} name={letters(said) ? said : ""} now={now} born={b.born} app={app} ask={ask} /></div>
      </div>}
    </div>
  );
}
