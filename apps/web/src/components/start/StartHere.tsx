"use client";
// F47 (switch «startHere»): four questions, one at a time, and the three pages to open first. Nothing is saved.
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2 } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { useUiMedia } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { START_Q, START_STEPS, type StartAnswers, type StartPage, startRank } from "@/lib/start-here";
import { track } from "@/lib/track";

export function StartHere({ pages }: { pages: StartPage[] }) {
  const t = useTranslations("StartHere"), th = useTranslations("Hub.t"), [a, setA] = useState<Partial<StartAnswers>>({}), [step, setStep] = useState(0), [from, setFrom] = useState(0), box = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  // From the box of the home the first answer is already given.
  useEffect(() => { const w = new URLSearchParams(location.search).get("why"); if (w && (START_Q.why as readonly string[]).includes(w)) { setA({ why: w }); setStep(1); } }, []);
  useEffect(() => { if (moved.current) box.current?.focus({ preventScroll: true }); }, [step]);
  const q = START_STEPS[step], src = useUiMedia("open.start"), side = step === 0 && !!src, done = !q, rank = done ? startRank(pages, a as StartAnswers) : [], three = rank.slice(from, from + 3);
  const pick = (v: string) => { moved.current = true; setA({ ...a, [q!]: v }); setStep(step + 1); setFrom(0); if (step === 3) track("start.done"); }, back = () => { moved.current = true; setStep(step - 1); };
  return (
    <div className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3d1a3f_0%,#160d14_62%)] text-[#F3E9DD]">
      {side && <div aria-hidden className="hov-open-pic relative aspect-[5/4] w-full sm:aspect-[2/1] lg:absolute lg:top-0 lg:right-0 lg:aspect-auto lg:h-[440px] lg:w-[46%]"><Image src={src} alt="" fill priority sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover object-[72%_50%]" /></div>}
      <div className={cn("relative p-6 sm:p-10 lg:p-14", side && "-mt-10 pt-0 sm:-mt-16 sm:pt-0 lg:mt-0 lg:pt-14")}>
      <h1 className={cn(step === 0 ? "max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance lg:max-w-[52%]" : "text-[17px] text-white/75")}>{t("title")}</h1>
      {step === 0 && <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>}
      {q ? <div key={q} className="hov-two-in mt-9">
        <p className="text-[16px] text-[#E8CB8F]">{t("step", { n: step + 1 })}</p>
        <h2 ref={box} tabIndex={-1} id="start-q" className="mt-2 max-w-3xl font-display text-[clamp(1.8rem,5vw,3rem)] leading-[1.05] text-balance outline-none">{t(`q.${q}`)}</h2>
        <ul aria-labelledby="start-q" className={cn("mt-7 grid gap-3", START_Q[q].length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2")}>{START_Q[q].map((v) => <li key={v}><button type="button" aria-pressed={a[q] === v} onClick={() => pick(v)} className={cn("group flex min-h-[76px] w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left text-[18px] leading-snug transition-colors hover:border-[#C9A46A] hover:bg-white/8", a[q] === v ? "border-[#C9A46A] bg-white/8" : "border-white/20")}><span className="min-w-0">{t(`a.${v}` as "a.me")}</span><Icon name="arrow" className="h-4.5 w-4.5 shrink-0 text-[#E8CB8F] transition-transform group-hover:translate-x-1" /></button></li>)}</ul>
        {step > 0 && <button type="button" onClick={back} className="mt-6 min-h-12 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("back")}</button>}
      </div> : <div key={`r${from}`} className="hov-two-in mt-4" aria-live="polite">
        <h2 ref={box} tabIndex={-1} className={cn(H2, "outline-none")}>{t(from ? "more" : "yours")}</h2>
        <ol className="mt-8 grid gap-x-6 gap-y-9 md:grid-cols-3">{three.map((x) => <li key={x.k} className="min-w-0"><Link href={x.href} onClick={() => track("start.open")} className="group grid grid-cols-[116px_minmax(0,1fr)] gap-5 md:block">
          <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-white/8 md:aspect-[4/3]"><Image src={x.img} alt="" fill sizes="(min-width: 768px) 360px, 116px" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></span>
          <span className="block min-w-0 self-center md:mt-5"><span className="block font-display text-[1.6rem] leading-tight">{th(`${x.k}.n` as "tarot.n")}</span><span className="mt-2 block text-[17px] leading-relaxed text-white/80">{th(`${x.k}.d` as "tarot.d")}</span><span className="mt-3 block text-[16px] text-[#E8CB8F]">{t(`time.${START_Q.time[x.time]}`)} · {t(`need.${START_Q.know[x.know]}`)}</span></span>
        </Link></li>)}</ol>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">{rank.length > from + 3 && from < 6 && <button type="button" onClick={() => { moved.current = true; setFrom(from + 3); track("start.more"); }} className={GOLD_BTN}>{t("other")}</button>}<button type="button" onClick={() => { moved.current = true; setA({}); setStep(0); setFrom(0); }} className="min-h-12 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("again")}</button></div>
      </div>}
      </div>
    </div>
  );
}
