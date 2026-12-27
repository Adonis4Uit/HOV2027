"use client";
// F34 (switch «matrixTwoRoads»): two choices put side by side; each part of the Matrix says which one it is for. No AI, nothing leaves the browser.
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { type Brings, BRINGS, type Voice, weigh } from "@/lib/matrix-two";
import { ROLE } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { DoorCard, full, useArc, useRole } from "./bits";
import type { PartProps } from "./parts";

type Road = { name: string; has: Brings[] };
export function TwoRoadsPart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixTwo"), arc = useArc(), role = useRole(), fmt = useFormatter(), line = lineOf(app), out = useRef<HTMLDivElement>(null), [r, setR] = useState<[Road, Road]>([{ name: "", has: [] }, { name: "", has: [] }]), [open, setOpen] = useState(false), ready = r[0].has.length > 0 && r[1].has.length > 0;
  const put = (i: 0 | 1, p: Partial<Road>) => setR((v) => v.map((q, j) => (j === i ? { ...q, ...p } : q)) as [Road, Road]), flip = (i: 0 | 1, b: Brings) => put(i, { has: r[i].has.includes(b) ? r[i].has.filter((y) => y !== b) : [...r[i].has, b].slice(-3) });
  const name = (i: 0 | 1) => r[i].name.trim() || t(i ? "second" : "first"), res = open && ready ? weigh(m, r[0].has, r[1].has) : null, of = (s: 0 | 1 | 2) => res!.voices.filter((v) => v.for === s);
  const heard = res && res.win ? [...of(res.win === 1 ? 2 : 1)].sort((a, b) => b.w - a.w)[0] : null, tone = ["#E8CB8F", "#9FD0DE"];
  const why = (v: Voice) => [v.like && t("likes", { x: t(`b.${v.like}`) }), v.hate && t("hates", { x: t(`b.${v.hate}`) })].filter(Boolean).join(" ");
  return (
    <section>
      <h2 className={H2}>{t("title")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("lead")}</p>
      <form className="mt-9" onSubmit={(e) => { e.preventDefault(); if (!ready) return; setOpen(true); track("mdeep.two2"); window.setTimeout(() => out.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }}>
        <div className="grid gap-x-12 gap-y-11 md:grid-cols-2">{([0, 1] as const).map((i) => (
          <fieldset key={i} className="min-w-0"><legend className="sr-only">{t(i ? "second" : "first")}</legend>
            <label className="block text-[16px] opacity-80" htmlFor={`road-${i}`}>{t(i ? "second" : "first")}</label>
            <input id={`road-${i}`} maxLength={60} value={r[i].name} placeholder={t(i ? "ph2" : "ph1")} onChange={(e) => put(i, { name: e.target.value })} className={cn("mt-1 block h-14 w-full border-b bg-transparent font-display text-[1.5rem] outline-none focus:border-gold", line)} />
            <p className="mt-6 text-[16.5px]">{t("brings")}</p>
            <div className="mt-3 flex flex-wrap gap-2">{BRINGS.map((b) => <button key={b} type="button" aria-pressed={r[i].has.includes(b)} onClick={() => flip(i, b)} className={cn("min-h-11 rounded-full border px-4 text-[16px] transition-colors", r[i].has.includes(b) ? "border-gold bg-gold/20" : cn(line, "hover:border-gold"))}>{t(`b.${b}`)}</button>)}</div>
          </fieldset>))}</div>
        <button type="submit" disabled={!ready} className={cn(GOLD_BTN, "mt-9")}>{t("go")}</button>{!ready && <p className="mt-3 text-[15.5px] opacity-70">{t("need")}</p>}
      </form>
      {res && <div ref={out} aria-live="polite" className="hov-two-in mt-12 scroll-mt-28 rounded-[26px] bg-[#141a33] p-6 text-[#F3E9DD] sm:p-10">
        <h3 className="max-w-3xl font-display text-[clamp(1.8rem,4.6vw,2.9rem)] leading-[1.08] text-balance [overflow-wrap:anywhere]">{res.win ? t("win", { name: name((res.win - 1) as 0 | 1) }) : t("even")}</h3>
        <div className="mt-7 flex h-2.5 overflow-hidden rounded-full bg-white/12" aria-hidden><span style={{ width: `${(res.a / (res.a + res.b || 1)) * 100}%`, background: tone[0] }} /><span className="ml-auto" style={{ width: `${(res.b / (res.a + res.b || 1)) * 100}%`, background: tone[1] }} /></div>
        <div className="mt-9 grid gap-x-12 gap-y-10 md:grid-cols-2">{([1, 2] as const).map((s) => <section key={s} className="min-w-0"><h4 className="font-display text-[1.6rem] leading-tight [overflow-wrap:anywhere]" style={{ color: tone[s - 1] }}>{name((s - 1) as 0 | 1)}</h4>
          {of(s).length ? <ul className="mt-4">{of(s).map((v) => <li key={v.k} className="grid grid-cols-[58px_minmax(0,1fr)] gap-4 border-t border-white/14 py-4"><DoorCard n={v.n} app={app} sizes="70px" /><div className="min-w-0"><p className="text-[15.5px] text-white/70">{role(ROLE[v.k])}</p><p className="font-display text-[1.25rem] leading-tight"><CardName t={arc.name(v.n)} /></p><p className="mt-1.5 text-[16.5px] leading-snug">{why(v)}</p></div></li>)}</ul> : <p className="mt-3 text-[16.5px] text-white/70">{t("none")}</p>}</section>)}</div>
        {of(0).length > 0 && <p className="mt-6 border-t border-white/14 pt-6 text-[16.5px] leading-relaxed text-white/80">{t("silent", { list: fmt.list(of(0).map((v) => role(ROLE[v.k])), { type: "conjunction" }) })}</p>}
        {heard && <p className="mt-6 border-t border-white/14 pt-6 font-display text-[clamp(1.3rem,3vw,1.7rem)] leading-snug">{t("mind", { point: role(ROLE[heard.k]), wants: x.arc[heard.n]!.wa!.replace(/[.]$/, "") })}</p>}
      </div>}
      <p className="mt-8 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("note")}</p>
    </section>
  );
}
