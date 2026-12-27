"use client";
// G41 (switch «arcPeople»): recognise an arcanum in people. A date of birth if she knows it, otherwise the twenty-two cards.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useArcTexts } from "@/components/matrix/Side";
import { GOLD_BTN, H2, lineOf, MiniCard } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { matrixPro } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { DoorCard, full, useArc } from "./bits";

const ALL = Array.from({ length: 22 }, (_, i) => i + 1);
export function ArcPeople({ app }: { app?: boolean }) {
  const t = useTranslations("ArcPeople"), book = useArcTexts(), arc = useArc(), line = lineOf(app), [date, setDate] = useState(""), [who, setWho] = useState<{ a: number; e: number } | null>(null), [n, setN] = useState(3), at = useRef<HTMLDivElement>(null), begun = useRef(false);
  useEffect(() => { if (!begun.current) { begun.current = true; setN((new Date().getDate() % 22) + 1); } }, []);
  const say = (k: string) => full(book?.[n]?.[k] ?? "…"), open = (k: number, jump = true) => { setN(k); track("arcp.card"); if (jump) requestAnimationFrame(() => at.current?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  return (
    <div className="space-y-14 md:space-y-20">
      <section className="rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a2446_0%,#140d16_60%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14"><h1 className="max-w-4xl font-display text-[clamp(2.6rem,7.6vw,4.9rem)] leading-[0.96] text-balance">{t("title")}</h1><p className="mt-5 max-w-2xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
        <form className="mt-8 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return; const m = matrixPro(date); setWho({ a: m.A, e: m.E }); setN(m.A); track("arcp.date"); }}><label className="block"><span className="text-[16px] text-white/75">{t("date")}</span><input type="date" required min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} className="mt-2 block h-14 w-56 rounded-full border border-white/30 bg-black/25 px-5 text-[17px] outline-none [color-scheme:dark] focus:border-[#C9A46A]" /></label><button type="submit" className={GOLD_BTN}>{t("go")}</button></form>
        {who && <div className="mt-8 grid gap-4 sm:grid-cols-2">{([["first", who.a], ["inside", who.e]] as const).map(([k, v]) => <button key={k} type="button" aria-pressed={n === v} onClick={() => open(v)} className={cn("flex items-center gap-5 rounded-[20px] border p-4 text-left transition-colors", n === v ? "border-[#C9A46A] bg-white/8" : "border-white/18 hover:border-white/45")}><span className="block w-16 shrink-0"><MiniCard c={{ n: v }} alt={false} /></span><span className="min-w-0"><span className="block text-[16px] text-[#E3C98F]">{t(k)}</span><span className="mt-1 block font-display text-[1.45rem] leading-tight">{arc.label(v)}</span></span></button>)}</div>}
      </section>
      <div ref={at} className="scroll-mt-28"><section key={n} aria-live="polite" className="hov-two-in grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,3fr)_minmax(0,8fr)]">
        <DoorCard n={n} app={app} sizes="(min-width:768px) 300px, 60vw" className="mx-auto w-44 md:w-full md:max-w-[290px]" />
        <div className="min-w-0"><h2 className="font-display text-[clamp(2rem,5.6vw,3.4rem)] leading-[1.02] text-balance">{arc.label(n)}</h2><p className="mt-5 font-display text-[clamp(1.35rem,3.4vw,1.75rem)] leading-snug">{say("pb")}</p>
          <dl className="mt-8">{([["wa", "wants"], ["fe", "fears"], ["ph", "hurts"], ["ps", "talk"]] as const).map(([k, l]) => <div key={k} className={cn("grid gap-x-8 gap-y-1 border-t py-5 lg:grid-cols-[11.5rem_minmax(0,1fr)]", line)}><dt className="text-[17px] text-gold">{t(l)}</dt><dd className="text-[17.5px] leading-relaxed">{say(k)}</dd></div>)}</dl></div>
      </section></div>
      <section><h2 className={H2}>{t("allT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("allX")}</p>
        <ul className="mt-8 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 sm:gap-x-5 lg:grid-cols-8">{ALL.map((k) => <li key={k}><button type="button" aria-pressed={k === n} onClick={() => open(k)} className="group block w-full text-center"><MiniCard c={{ n: k }} alt={false} className={cn("transition-transform duration-500 group-hover:-translate-y-1", k === n && "ring-2 ring-gold")} /><span className={cn("mt-2.5 block text-[15px] leading-tight", k === n && "text-gold")}>{arc.old(k)}</span></button></li>)}</ul></section>
    </div>
  );
}
