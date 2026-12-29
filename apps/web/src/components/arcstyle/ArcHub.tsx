"use client";
/** /matrix/style (switch «arcStyle»): from the date to the two numbers that dress a person, the portrait and the centre; then the wall of the 22 arcana. */
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { GOLD_BTN, Night, useBorn } from "@/components/cycles/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { matrixPro } from "@/lib/matrix-pro";
import type { Payment } from "@/lib/settings";
import { track } from "@/lib/track";
import { ArcStyle, Shot } from "./ArcStyle";
import { useArcStyle } from "./hooks";
import { PackBar, PackGate } from "./PackGate";

type Wall = { n: number; name: string; words: string; img: string; hex: string[] }[];
export function ArcHub({ wall, payment, app }: { wall: Wall; payment: Payment; app?: boolean }) {
  const t = useTranslations("ArcStyle.hub"), b = useBorn(), m = useMemo(() => (b.born ? matrixPro(b.born.date) : null), [b.born]), [side, setSide] = useState<"A" | "E">("A"), n = m ? m[side] : null, q = useArcStyle(n), line = app ? "border-white/15" : "border-hairline", base = app ? "/hovapp/arc-style" : "/matrix/style", nm = (x: number) => wall[x - 1]!;
  return (
    <div className="space-y-16 md:space-y-24">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#4b2a1c" pic="tile.arcstyle">
        {m ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:gap-6">{(["A", "E"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={side === k} onClick={() => { setSide(k); track("arcstyle.side"); document.getElementById("mine")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={cn("group flex min-w-0 items-center gap-4 rounded-[20px] border p-3 text-left transition-colors sm:flex-col sm:items-stretch sm:p-4 lg:flex-row lg:items-center", side === k ? "border-[#C9A46A] bg-white/[0.07]" : "border-white/20 hover:border-white/50")}>
            <Shot src={nm(m[k]).img} sizes="(min-width: 640px) 260px, 34vw" className="aspect-[4/5] w-[34%] shrink-0 sm:w-full lg:w-[42%]" />
            <span className="min-w-0"><span className="block text-[16px] text-[#E8CB8F]">{t(`p.${k}`)}</span><span className="mt-1 block font-display text-[clamp(1.7rem,4vw,2.5rem)] leading-[1.02] text-balance">{m[k]} · {nm(m[k]).name}</span><span className="mt-2 block text-[16px] leading-snug text-white/75">{t(`px.${k}`)}</span></span>
          </button>
        ))}</div> : undefined}
      </Night>
      <PackBar app={app} />

      {m && n && <div id="mine" className="scroll-mt-28 space-y-16 md:space-y-24">
        {q.v ? <ArcStyle key={n} d={q.v} app={app} kicker={t(`p.${side}`)} level={2} /> : q.bad ? <p role="alert" className="text-[17px]">{t("bad")} <button type="button" onClick={q.again} className="underline underline-offset-[6px] hover:text-gold">{t("again")}</button></p> : <div aria-hidden className="grid gap-9 lg:grid-cols-2"><div className={cn("aspect-[4/5] animate-pulse rounded-[26px] border", line)} /><div className={cn("h-72 animate-pulse rounded-[26px] border", line)} /></div>}
        {m.A !== m.E && <button type="button" onClick={() => { setSide(side === "A" ? "E" : "A"); document.getElementById("mine")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={GOLD_BTN}>{t(`next.${side}`)}</button>}
      </div>}

      <PackGate payment={payment} app={app} here={base} line={line} img={(m ? nm(m.A) : nm(10)).img} />

      <section>
        <h2 className="font-display text-[clamp(2.2rem,5.6vw,3.8rem)] leading-[1] text-balance">{t("allT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("allX")}</p>
        <ul className="mt-9 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">{wall.map((x) => <li key={x.n} className="min-w-0"><Link href={`${base}/${x.n}`} className="group block"><Shot src={x.img} sizes="(min-width: 1024px) 280px, 45vw" className="aspect-[4/5] w-full transition-transform duration-700 group-hover:-translate-y-1" /><span className="mt-2.5 flex h-2 overflow-hidden rounded-full" aria-hidden>{x.hex.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}</span><span className="mt-3 block font-display text-[clamp(1.35rem,3.4vw,1.8rem)] leading-tight group-hover:text-gold">{x.n} · {x.name}</span><span className="mt-1 block text-[15.5px] leading-snug opacity-75">{x.words}</span></Link></li>)}</ul>
      </section>
    </div>
  );
}

/** The page of one arcanum: drawn by the server with what is free, completed here for who has the pack. */
export function ArcPage({ first, payment, app }: { first: import("@/lib/arc-cfg").ArcOut; payment: Payment; app?: boolean }) {
  const q = useArcStyle(first.n, first), d = q.v ?? first, base = app ? "/hovapp/arc-style" : "/matrix/style", t = useTranslations("ArcStyle"), line = app ? "border-white/15" : "border-hairline", side = (n: number) => ((n + 21) % 22) + 1;
  return (
    <div className="space-y-16 md:space-y-24">
      <ArcStyle d={d} app={app} />
      <PackGate payment={payment} app={app} here={`${base}/${first.n}`} line={line} img={d.board} />
      <nav aria-label={t("others")} className={cn("flex items-center justify-between gap-4 border-t pt-6 text-[17px]", line)}>
        <Link href={`${base}/${side(first.n - 1)}`} className="inline-flex min-h-12 items-center gap-2 hover:text-gold">← {side(first.n - 1)}</Link><Link href={base} className="inline-flex min-h-12 items-center underline decoration-gold underline-offset-[7px]">{t("all")}</Link><Link href={`${base}/${side(first.n + 1)}`} className="inline-flex min-h-12 items-center gap-2 hover:text-gold">{side(first.n + 1)} →</Link>
      </nav>
    </div>
  );
}
