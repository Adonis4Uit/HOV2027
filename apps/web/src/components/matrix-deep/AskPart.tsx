"use client";
// E73: a question, and the three points of the Matrix that can answer it. No AI: the words of the question choose the doors, here in the browser.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";
import { cn } from "@/lib/cn";
import { DOORS, nowOf, type Topic, topicOf, TOPICS } from "@/lib/matrix-deep";
import { ROLE } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { DoorCard, full, useArc, useRole } from "./bits";
import type { PartProps } from "./parts";

export function AskPart({ x, m, date, now, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), role = useRole(), [q, setQ] = useState(""), [topic, setTopic] = useState<Topic | null>(null), [asked, setAsked] = useState(false), [said, setSaid] = useState(""), dl = useDelicate(said), out = useRef<HTMLDivElement>(null), o = nowOf(date, now), line = lineOf(app);
  const show = () => window.setTimeout(() => out.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80), ask = (e: React.FormEvent) => { e.preventDefault(); if (q.trim().length < 4) return; setSaid(q.trim()); setTopic(topicOf(q)); setAsked(true); track("mdeep.asked"); show(); };
  const doors = topic ? DOORS[topic].map(([k, f]) => { const n = k === "now" ? o.month : k === "year" ? o.year : m[k]; return { k, n, f, title: k === "now" ? t("ask.month") : k === "year" ? t("ask.year", { y: now.getFullYear() }) : role(ROLE[k]) }; }) : [];
  return (
    <section>
      <h2 className={H2}>{t("askT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("askX")}</p>
      <form onSubmit={ask} className="mt-8 max-w-3xl"><label htmlFor="mdeep-q" className="text-[16px] opacity-80">{t("ask.label")}</label>
        <textarea id="mdeep-q" rows={2} maxLength={240} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ask.ph")} className={cn("mt-2 block w-full resize-y rounded-2xl border bg-transparent px-5 py-4 font-display text-[clamp(1.3rem,3.4vw,1.7rem)] leading-snug outline-none focus:border-gold", line)} />
        <button type="submit" disabled={q.trim().length < 4} className={cn(GOLD_BTN, "mt-5")}>{t("ask.go")}</button></form>
      <div ref={out} aria-live="polite" className="scroll-mt-28">
        {asked && dl.kind && <DelicateNote kind={dl.kind} dark={app} className="mt-9" other />}
        {asked && !dl.stop && <div className="mt-9">
          <p className="text-[17px]">{t(topic ? "ask.about" : "ask.which")}</p>
          <div className="mt-3 flex flex-wrap gap-2.5">{TOPICS.map((k) => <button key={k} type="button" aria-pressed={topic === k} onClick={() => { setTopic(k); }} className={cn("min-h-12 rounded-full border px-5 text-[16px]", topic === k ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t(`topic.${k}`)}</button>)}</div>
        </div>}
        {topic && !dl.stop && <div key={topic} className="hov-two-in mt-9 rounded-[26px] bg-[#141a33] p-6 text-[#F3E9DD] sm:p-10">
          <p className="max-w-3xl font-display text-[clamp(1.5rem,3.6vw,2.2rem)] leading-snug text-balance [overflow-wrap:anywhere]">«{said}»</p>
          <ol className="mt-9 grid gap-9 md:grid-cols-3">{doors.map((d, i) => <li key={i} className="grid grid-cols-[84px_minmax(0,1fr)] gap-5 md:block"><DoorCard n={d.n} app={app} sizes="140px" className="md:w-[116px]" /><div className="min-w-0 md:mt-5"><p className="text-[15.5px] text-[#E8CB8F]">{d.title}</p><h3 className="mt-1 font-display text-[1.45rem] leading-tight"><CardName t={arc.name(d.n)} /></h3><p className="mt-3 text-[17px] leading-relaxed">{full((x.arc[d.n]![d.f] ?? "").replace(/^[^:]{3,14}: (.)/, (s, c: string) => (d.f === "ro" ? c.toUpperCase() : s)))}</p></div></li>)}</ol>
          <p className="mt-9 border-t border-white/15 pt-6 text-[17.5px] leading-relaxed">{t("ask.back")} <span className="font-display text-[1.3em] leading-tight">{x.arc[doors[0]!.n]!.q}</span></p>
        </div>}
      </div>
      <p className="mt-8 text-[15.5px] opacity-70">{t("ask.private")}</p>
    </section>
  );
}
