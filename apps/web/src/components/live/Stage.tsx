"use client";
/** N94: what is being explained now, for both sides of the live table: the card large, beside it the words of whoever reads; under it the whole spread in small. */
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import type { Face } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import { FINAL, type LiveCard, type LiveLine, type LiveView, TOGETHER } from "@/lib/live";
import { Marks } from "./LiveParts";
import { Translate } from "./Translate";

type Look = { places: number[]; cards: LiveCard[]; faces: Face[]; back: string | null; ratio: number; name: (p: number) => string; lines: LiveLine[] };
/** The spread in small: touch one to look at it. A dot = already explained. */
export function Strip({ places, cards, faces, back, ratio, name, lines, cur, live, onPick, ends, small, big, onInfo, infoName, className }: Look & { /** N95, on the phone of the reader: larger cards. */ big?: boolean; /** The small round button on every card: opens its meaning and the ready texts. */ onInfo?: (p: number) => void; infoName?: (p: number) => string; cur: number | null; /** The one the reader is speaking of. */ live?: number | null; onPick: (p: number) => void; /** Also «together» and «the answer». */ ends?: boolean; small?: boolean; className?: string }) {
  const t = useTranslations("LiveTable"), row = useRef<HTMLDivElement>(null), said = (k: number) => lines.some((x) => x.side === "reader" && x.card === k);
  useEffect(() => { const el = row.current, x = el?.querySelector<HTMLElement>('[aria-current="true"]')?.parentElement; if (el && x) el.scrollTo({ left: x.offsetLeft - el.clientWidth / 2 + x.clientWidth / 2, behavior: "smooth" }); }, [cur]);
  const h = big ? (places.length > 4 ? "clamp(104px,15.5dvh,132px)" : "clamp(112px,17.5dvh,150px)") : small ? 84 : 92, col = big ? "w-[94px]" : small ? "w-[84px]" : "w-[78px]";
  const info = (p: number) => onInfo && <button type="button" onClick={() => onInfo(p)} aria-label={infoName?.(p)} title={infoName?.(p)} className="group/i absolute -top-2.5 -right-0.5 z-10 grid h-11 w-11 place-items-center"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#F0D9A4] text-[#3a1a2c] shadow-[0_4px_14px_rgba(0,0,0,.55)] ring-2 ring-[#1d0e19] transition-transform group-hover/i:scale-110 group-active/i:scale-95"><Icon name="search" className="h-4 w-4" /></span></button>;
  return (
    <div ref={row} className={cn("hov-noscrollbar flex items-start justify-center-safe gap-2.5 overflow-x-auto px-4 pb-2 sm:gap-3.5", onInfo ? "pt-4" : "pt-3", className)}>
      {places.map((p) => { const c = cards.find((x) => x.p === p), f = c?.up ? faces.find((x) => x.n === c.c) : undefined, on = cur === p; return (
        <div key={p} className={cn("relative shrink-0 transition-transform duration-300", col, on && "-translate-y-1")}>{f && info(p)}<button type="button" aria-current={on || undefined} disabled={!c} onClick={() => onPick(p)} aria-label={f ? `${name(p)}: ${f.name}` : name(p)} className="group w-full text-center">
          <span className={cn("relative mx-auto block overflow-hidden rounded-[7px] transition-shadow", on ? "ring-2 ring-[#F0D9A4] shadow-[0_10px_26px_rgba(240,217,164,.28)]" : "ring-1 ring-white/25 group-hover:ring-white/60", !c && "border border-dashed border-white/40 ring-0")} style={{ height: h, aspectRatio: ratio }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f ? <img src={f.img} alt="" className={cn("h-full w-full bg-[#F3EEE6] object-cover", c?.r && "rotate-180", !on && "opacity-85 group-hover:opacity-100")} /> : c ? <CardBack src={back} /> : null}
            {said(p) && <span aria-hidden className="absolute right-1 bottom-1 grid h-5 w-5 place-items-center rounded-full bg-[#2F7D55] text-white"><Icon name="check" className="h-3 w-3" /></span>}
            {live === p && !on && <span aria-hidden className="absolute top-1 right-1 h-3 w-3 animate-[hov-pulse_1.8s_ease-in-out_infinite] rounded-full bg-[#F0D9A4]" />}
          </span>
          <span className={cn("mt-1.5 line-clamp-2 min-h-[2.3em] text-[14px] leading-[1.15]", on ? "text-[#F6DFA6]" : "text-white/75")}>{name(p)}</span>
        </button></div>); })}
      {ends && ([TOGETHER, FINAL] as const).filter((k) => said(k) || (!!onInfo && (k === FINAL || places.length > 1))).map((k) => <div key={k} className={cn("relative shrink-0", col)}>{info(k)}<button type="button" aria-current={cur === k || undefined} onClick={() => onPick(k)} className="group w-full text-center"><span className={cn("mx-auto grid place-items-center rounded-[7px] bg-[#C9A46A]/15 text-[#F0D9A4] transition-shadow", cur === k ? "ring-2 ring-[#F0D9A4]" : "ring-1 ring-white/25 group-hover:ring-white/60")} style={{ height: h, aspectRatio: ratio }}><Icon name={k === FINAL ? "star" : "tarot"} className="h-6 w-6" /></span><span className={cn("mt-1.5 line-clamp-2 min-h-[2.3em] text-[14px] leading-[1.15]", cur === k ? "text-[#F6DFA6]" : "text-white/75")}>{t(k === FINAL ? "final" : "together")}</span></button></div>)}
    </div>
  );
}

const SPARKS = [[-118, -96, 120], [-92, 74, 260], [-46, -138, 180], [38, -146, 60], [104, -104, 220], [126, 12, 340], [96, 92, 140], [22, 140, 300], [-64, 128, 80], [-130, 8, 380]] as const;
export function Stage({ v, cur, live, other, writing, hint, onZoom, onMark, reversed, phone, sparks, ...k }: Look & { /** Small lights around a card that is just being explained. */ sparks?: boolean; /** N95: inside the small screen that shows the reader what the client sees: always the look of a phone, whatever the screen around it. */ phone?: boolean; v: LiveView; cur: number; /** The one the reader is speaking of. */ live: number | null; other: string; writing: boolean; hint?: string; onZoom?: (p: number) => void; onMark?: (l: LiveLine, m: "yes" | "more" | null) => void; reversed: string }) {
  const t = useTranslations("LiveTable"), c = k.cards.find((x) => x.p === cur), f = c?.up ? k.faces.find((x) => x.n === c.c) : undefined, mine = k.lines.filter((x) => x.side === "reader" && x.card === cur), many = k.places.map((p) => k.cards.find((x) => x.p === p)).filter((x): x is LiveCard => !!x?.up), box = useRef<HTMLDivElement>(null), reader = v.side === "reader", /** On a phone: once there are words, the card goes beside its name and the words get the room. */ tight = cur < TOGETHER && mine.length > 0;
  useEffect(() => { box.current?.scrollTo({ top: 0, behavior: "smooth" }); }, [cur]);
  return (
    <div ref={box} className={cn("h-full overflow-y-auto overscroll-contain px-5 pt-3 pb-8", !phone && "sm:px-10")}>
      <div className={cn("mx-auto flex min-h-full max-w-5xl flex-col items-center justify-center gap-6", cur < TOGETHER && !phone && "md:flex-row md:items-center md:gap-12", tight && (phone ? "!grid grid-cols-[auto_minmax(0,1fr)] content-center !gap-x-4 !gap-y-1" : "max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:content-center max-md:gap-x-5 max-md:gap-y-1"))}>
        {cur < TOGETHER ? (
          <button key={cur} type="button" disabled={!f} onClick={() => onZoom?.(cur)} aria-label={f ? t("zoom") : k.name(cur)} className="hov-stage-card relative shrink-0">{sparks && !phone && !!f && <span aria-hidden className="hov-sparks">{SPARKS.map((x, i) => <i key={i} style={{ "--x": `${x[0]}px`, "--y": `${x[1]}px`, animationDelay: `${x[2]}ms` } as React.CSSProperties} />)}</span>}
            <span aria-hidden className="absolute -inset-[22%] bg-[radial-gradient(closest-side,rgba(240,205,140,.34),rgba(201,120,150,.14)_55%,transparent)]" />
            <span className={cn("relative block overflow-hidden rounded-[14px] shadow-[0_34px_80px_-18px_rgba(0,0,0,.85)] ring-1 ring-[#E8C27A]/80 transition-[height] duration-500", phone ? (tight ? "h-[150px]" : "h-[240px]") : cn(reader ? "md:h-[min(44dvh,470px)]" : "md:h-[min(58dvh,540px)]", tight ? "h-[min(25dvh,200px)]" : "h-[min(38dvh,330px)]"))} style={{ aspectRatio: k.ratio }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f ? <img src={f.img} alt={f.name} className={cn("h-full w-full bg-[#F3EEE6] object-cover", c?.r && "rotate-180")} /> : c ? <CardBack src={k.back} /> : null}
            </span>
          </button>
        ) : (
          <div key={cur} aria-hidden className="relative flex w-full max-w-2xl justify-center pt-4 pb-5">{many.map((x, i) => { const mid = (many.length - 1) / 2, u = mid ? (i - mid) / mid : 0, g = k.faces.find((y) => y.n === x.c); return <span key={x.p} className="hov-stage-card relative min-w-0 basis-[clamp(58px,20%,128px)]" style={{ marginInline: many.length > 5 ? "-1.8%" : "-0.6%", transform: `translateY(${Math.round(u * u * 18)}px) rotate(${(u * 7).toFixed(1)}deg)`, animationDelay: `${i * 90}ms`, zIndex: i }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {g && <img src={g.img} alt="" className={cn("w-full rounded-[9px] bg-[#F3EEE6] shadow-[0_18px_40px_-10px_rgba(0,0,0,.8)] ring-1 ring-[#E8C27A]/70", x.r && "rotate-180")} />}</span>; })}</div>
        )}
        <div className={cn("w-full min-w-0", tight ? (phone ? "contents" : "max-w-xl max-md:contents") : cur < TOGETHER ? (phone ? "text-center" : "max-w-xl max-md:text-center") : "max-w-2xl text-center")}>
          <div className="min-w-0">
          <p className="text-[16.5px] text-[#E3C98F]">{cur === TOGETHER || cur === FINAL ? (v.state.q ? v.state.q : t("noQ")) : k.name(cur)}</p>
          <h2 className={cn("mt-1 font-display leading-[1.04] text-balance", phone ? "text-[1.7rem]" : "text-[clamp(1.9rem,5vw,3.1rem)]")}>{cur === TOGETHER ? t("together") : cur === FINAL ? t("final") : f ? `${f.name}${c?.r ? `, ${reversed}` : ""}` : t("covered")}</h2></div>
          <div className={cn(tight && (phone ? "col-span-2" : "max-md:col-span-2"))}>
          {mine.map((x) => <div key={x.id} data-line={x.id} className="hov-rise mt-5"><p className={cn("leading-relaxed whitespace-pre-line", cur === FINAL ? cn("font-display leading-[1.42]", phone ? "text-[1.28rem]" : "text-[clamp(1.3rem,3vw,1.7rem)]") : phone ? "text-[1.05rem]" : "text-[clamp(1.08rem,1.6vw,1.22rem)]")}>{x.body}</p>{x.edited && <span className="text-[14.5px] text-white/55">{t("edited")}</span>}<div className={cn("flex flex-wrap items-center gap-x-4", cur >= TOGETHER && "justify-center")}><Marks l={x} onMark={onMark ? (m) => onMark(x, m) : undefined} /></div>{!reader && !phone && <Translate v={v} l={x} className="mt-1 text-left" />}</div>)}
          {!mine.length && <p className="mt-4 text-[17px] leading-relaxed text-white/80">{hint}</p>}
          {!reader && !phone && live === cur && (writing || !mine.length) && <p role="status" className={cn("mt-5 inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2.5 text-[16px]")}><span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-[hov-pulse_1.2s_ease-in-out_infinite] rounded-full bg-[#F0D9A4]" style={{ animationDelay: `${i * 180}ms` }} />)}</span>{t(writing ? "stage.writing" : "stage.looks", { n: other })}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
