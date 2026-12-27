"use client";
import { CardName } from "@/components/matrix/CardName";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { KeepReading } from "@/components/mine/KeepReading";
import { Link } from "@/i18n/navigation";
import { useFeature } from "@/components/ui/SiteUi";
import { cardHits } from "@/lib/card-hits";
import { cn } from "@/lib/cn";
import type { DeepOuts } from "@/lib/tarot-log";
import { type Room, type Spread, type Topic, TOPICS } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import type { RoomCfg } from "@/lib/tarot-rooms";
import { track } from "@/lib/track";
import { type Drawn, type Reading, ROOM_BTN, ROOM_GHOST } from "./kit";
import { CardBack } from "@/components/matrix/CardBack";
import { GrowNext, MoonNote } from "./RoomExtras";
import { CardOpen } from "@/components/tarot/CardSigns";
import { Board } from "./RoomTable";
import { TarotPdfButton } from "./TarotPdfButton";
import { DatedSteps } from "./DatedSteps";
import { type Layer, LayerBar, LayerNext, SymbolsLayer, useLayers } from "./Layers";

const H = "font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-[1.05] text-balance";
const P = "text-[17.5px] leading-[1.7] text-[#F3E9DD]/90";

/** The finished reading: the table stays beside the text, and the card being read lights up. */
export function RoomReading({ room, r, spread, drawn, q, cfg, back, ratio, contain, app, signs, onAgain, onSame, below, outs, deck, deckSlug, at: made, note, home, canClear, onClear, under, onUnder, asks, onAsk, onTopic }: { /** Reads the same cards again for another part of life (G43). */ onTopic?: (t: Topic) => void; /** One more card (N88): explain the i-th, turn the last of the deck, open a new place. */ canClear: (i: number) => boolean; onClear: (i: number) => void; under: boolean; onUnder: () => void; asks?: string[]; onAsk: (k: string) => void; room: Room; r: Reading; spread: Spread; drawn: Drawn[]; q: string; cfg: RoomCfg; back?: string | null; ratio: number; contain: boolean; app?: boolean; signs: Record<string, string>; onAgain: () => void; onSame: () => void; below?: React.ReactNode; /** The paid readings already written for these cards: they go into the PDF. */ outs?: DeepOuts; deck?: string; /** Whose signs are read in the last layer. */ deckSlug?: string; /** A reading opened from the account: when it was made, what she wrote under it. */ at?: string; note?: string; /** «Kept in your account». */ home?: React.ReactNode }) {
  const dl = useDelicate(q), t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), couture = room === "couture", rank = useFeature("cardRanking"), other = useFeature("otherQuestion"), count = (k: "saved" | "piece") => { if (rank) cardHits(k, room, drawn.map((c) => c.n)); }, refs = useRef<(HTMLElement | null)[]>([]), [at, setAt] = useState<number | null>(null), [bridge, setBridge] = useState(r.wearFirst), signsOn = useFeature("cardSymbols"), [lay, setLay] = useLayers(cfg.layers, !!made), n = r.cards.length;
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-35% 0px -50% 0px" });
    refs.current.forEach((e) => e && io.observe(e));
    return () => io.disconnect();
  }, [r, lay]);
  const go = (i: number) => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" });
  const jump = r.extra.find((e) => e.kind === "jump"), deep = r.extra.find((e) => e.kind === "under"), clearOf = (i: number) => r.extra.filter((e) => e.kind === "clear" && e.of === i), pic = (c: { img: string; rev?: boolean }, w: string, sizes: string) => <span className={cn("relative block shrink-0 self-start overflow-hidden rounded-[8px] bg-[#F3EEE6] shadow-[0_16px_34px_-18px_rgba(0,0,0,.85)]", w, c.rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={c.img} alt="" sizes={sizes} fit={contain ? "contain" : "cover"} /></span>;
  const swatches = (p: string[], big?: boolean) => <span className="flex flex-wrap gap-2">{p.map((c) => <span key={c} className={cn("rounded-full ring-1 ring-white/25", big ? "h-11 w-11" : "h-7 w-7")} style={{ background: c }} />)}</span>;
  const story = r.whole.length > 0 || r.crossings.length > 0 || r.pairs.length > 0 || !!r.synthesis, has: Layer[] = [1, ...(story ? [2 as const] : []), 3, ...(signsOn ? [4 as const] : [])], see = (k: Layer) => lay === 0 || lay >= k;
  const cards = <>
      {(jump || r.me) && (
        <div className={cn("mt-10 grid gap-8 border-y border-white/15 py-8 lg:gap-14", jump && r.me && "lg:grid-cols-2")}>
          {jump && <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-5 sm:grid-cols-[116px_minmax(0,1fr)] sm:gap-7">{pic(jump, "w-full", "116px")}<div className="min-w-0"><p className="text-[16px] text-[#E3C98F]">{jump.pos}</p><h3 className="mt-1 font-display text-[1.7rem] leading-tight"><CardName t={jump.name} />{jump.rev && <>{" "}<span className="inline-block text-[0.62em] text-white/70">{t("reversed")}</span></>}</h3><p className="mt-3 text-[17px] leading-relaxed text-white/90">{jump.say}</p><p className="mt-2 text-[16.5px] leading-relaxed text-white/80 lg:max-w-3xl">{couture ? jump.style : jump.text}</p></div></div>}
          {r.me && <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-5 sm:grid-cols-[116px_minmax(0,1fr)] sm:gap-7">{pic(r.me, "w-full", "116px")}<div className="min-w-0"><p className="text-[16px] text-[#E3C98F]">{t("me.title")}</p><h3 className="mt-1 font-display text-[1.7rem] leading-tight"><CardName t={r.me.name} /></h3><p className="mt-3 text-[17px] leading-relaxed text-white/90">{r.me.text}</p></div></div>}
        </div>
      )}
      {r.duo && (
        <section className="mt-10 rounded-[24px] bg-black/28 p-6 sm:p-9">
          <h3 className="font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-tight">{t("x.duo")}</h3>
          <ul className="mt-5 grid gap-x-10 gap-y-3 sm:grid-cols-3">{r.duo.rows.map((x) => { const k = x.indexOf(":"); return <li key={x} className="border-t border-white/20 pt-3"><span className="block text-[16px] text-[#E3C98F]">{x.slice(0, k)}</span><span className="mt-1 block text-[17px] leading-snug first-letter:uppercase">{x.slice(k + 2)}</span></li>; })}</ul>
          <p className="mt-6 max-w-3xl font-display text-[clamp(1.3rem,3.4vw,1.7rem)] leading-snug">{r.duo.end}</p>
        </section>
      )}

      <div className={cn("mt-12 grid gap-12 lg:gap-16", n > 1 && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
        {n > 1 && <div className="lg:sticky lg:top-6 lg:self-start"><Board spread={spread} drawn={drawn} open={spread.pos.map(() => true)} reading={r} back={back} ratio={ratio} contain={contain} ties={r.ties} onTurn={go} active={at} max={150} className={cn("w-full", n > 7 ? "h-[clamp(400px,62vw,620px)]" : "h-[clamp(200px,46vw,460px)]")} />{r.tiesText && <div className="mt-6 text-[16px] leading-relaxed text-white/80"><p>{r.tiesText}</p><p aria-hidden className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-white/70">{r.ties.some((x) => x.k !== "foe") && <span className="flex items-center gap-2.5"><span className="h-[3px] w-7 rounded-full bg-[#F6DFA6] shadow-[0_0_8px_#ffd98a]" />{t("x.help")}</span>}{r.ties.some((x) => x.k === "foe") && <span className="flex items-center gap-2.5"><span className="w-7 border-t-2 border-dashed border-[#E9907F]" />{t("x.quench")}</span>}</p></div>}</div>}
        <ol className="min-w-0 space-y-12">
          {r.cards.map((c, i) => (
            <li key={i} ref={(e) => { refs.current[i] = e; }} data-i={i} className="grid grid-cols-[92px_minmax(0,1fr)] gap-x-5 gap-y-4 border-t border-white/15 pt-7 sm:grid-cols-[148px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-8">
              <span className={cn("relative block w-full self-start overflow-hidden rounded-[9px] sm:row-span-2 bg-[#F3EEE6] shadow-[0_22px_44px_-20px_rgba(0,0,0,.85)]", c.rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={c.img} alt={c.name} sizes="(min-width: 640px) 148px, 92px" fit={contain ? "contain" : "cover"} />{drawn[i] && <CardOpen n={drawn[i]!.n} name={c.name} deck={couture ? "venus" : undefined} mark turn={c.rev} />}</span>
              <div className="min-w-0">
                <p className="text-[16px] leading-snug text-[#E3C98F]">{n > 1 ? `${i + 1}. ` : ""}{c.pos}<span className="text-white/65"> · {c.hint}</span></p>
                <h3 className="mt-1.5 font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-tight"><CardName t={c.name} />{c.rev && <>{" "}<span className="inline-block text-[0.62em] text-white/70">{t("reversed")}</span></>}</h3>
                <p className="mt-2 text-[15.5px] text-white/70">{c.kw.join(", ")}</p>
              </div>
              <div className="col-span-2 space-y-3.5 sm:col-span-1 sm:col-start-2">
                {couture ? <>
                  <p className={cn(P, "font-display text-[1.45rem] leading-snug")}>{c.style}</p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3">{swatches(c.palette)}<span className="text-[16.5px] text-white/85">{c.fabric}</span></div>
                  <p className={P}><span className="text-[#E3C98F]">{t("shadow")}:</span> {c.shadow}</p>
                </> : <>
                  <p className={P}>{c.text} {c.here}</p>
                  {c.life && <dl className="space-y-2.5 border-l border-white/20 pl-5">{(["love", "work", "money"] as const).map((k, j) => <div key={k}><dt className="inline text-[16.5px] text-[#E3C98F]">{t(`on.${k}`)}</dt> <dd className="inline text-[16.5px] leading-relaxed text-white/85">{c.life![j]}</dd></div>)}</dl>}
                  {c.on && <p className={P}><span className="text-[#E3C98F]">{t(`on.${r.topic}`)}</span> {c.on}</p>}
                </>}
                {(i === r.ally || i === r.obstacle) && <p className="text-[16px] text-white/75"><Icon name={i === r.ally ? "star" : "moon"} className="mr-2 inline h-4 w-4 text-[#C9A46A]" />{t(i === r.ally ? "ally" : "obstacle")}</p>}
                {c.near && <p className="text-[16px] leading-relaxed text-white/75"><span aria-hidden className={cn("mr-2.5 inline-block h-2 w-2 rounded-full align-middle", c.near.k === "strong" ? "bg-[#F6DFA6] shadow-[0_0_8px_#ffd98a]" : "bg-[#E9907F]")} />{c.near.text}</p>}
                {clearOf(i).map((e) => <div key={e.n} className="grid grid-cols-[72px_minmax(0,1fr)] gap-4 rounded-[18px] bg-black/28 p-4 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-5 sm:p-5">{pic(e, "w-full", "88px")}<div className="min-w-0"><p className="text-[15.5px] text-[#E3C98F]">{t("x.explains")}</p><h4 className="mt-0.5 font-display text-[1.4rem] leading-tight"><CardName t={e.name} />{e.rev && <>{" "}<span className="inline-block text-[0.65em] text-white/70">{t("reversed")}</span></>}</h4><p className="mt-2 text-[16.5px] leading-relaxed text-white/90">{e.say}</p><p className="mt-1.5 text-[16px] leading-relaxed text-white/75">{couture ? e.style : e.text}</p></div></div>)}
                {canClear(i) && <button type="button" onClick={() => onClear(i)} className={ROOM_GHOST}><Icon name="plus" className="h-4 w-4 text-[#C9A46A]" />{t("x.clear")}</button>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {asks && <GrowNext asks={asks} onAsk={onAsk} />}
      {deep ? (
        <section className="mt-16 grid grid-cols-[104px_minmax(0,1fr)] gap-6 rounded-[24px] bg-black/28 p-6 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-9 sm:p-9">{pic(deep, "w-full", "150px")}<div className="min-w-0"><p className="text-[16px] text-[#E3C98F]">{t("x.under")}<span className="text-white/65"> · {deep.hint}</span></p><h3 className="mt-1 font-display text-[clamp(1.7rem,4.4vw,2.5rem)] leading-tight"><CardName t={deep.name} />{deep.rev && <>{" "}<span className="inline-block text-[0.6em] text-white/70">{t("reversed")}</span></>}</h3><p className={cn(P, "mt-4")}>{deep.say}</p><p className="mt-3 text-[17px] leading-relaxed text-white/80">{couture ? deep.style : deep.text}</p></div></section>
      ) : under ? (
        <section className="mt-16 flex flex-wrap items-center gap-7 rounded-[24px] border border-white/20 p-6 sm:flex-nowrap sm:p-9"><button type="button" onClick={onUnder} aria-label={t("x.underTurn")} className="relative block w-[84px] shrink-0 transition-transform hover:-translate-y-1" style={{ aspectRatio: ratio }}>{[3, 2, 1, 0].map((k) => <span key={k} className="absolute inset-0" style={{ transform: `translate(${k * 1.6}px, ${k * 2.2}px)` }}><CardBack src={back} /></span>)}</button><div className="min-w-0 basis-60 grow"><h3 className="font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-tight">{t("x.under")}</h3><p className="mt-1.5 max-w-xl text-[17px] leading-relaxed text-white/80">{t("x.underText")}</p></div><button type="button" onClick={onUnder} className={cn(ROOM_BTN, "w-full sm:w-auto sm:shrink-0")}>{t("x.underTurn")}</button></section>
      ) : null}
      {spread.letgo && r.cards[2] && <MoonNote card={r.cards[2]} ratio={ratio} contain={contain} />}
  </>;
  const together = <>
      {((cfg.cross && r.crossings.length > 0) || (cfg.pairs && r.pairs.length > 0) || (cfg.synthesis && r.synthesis)) && (
        <section className="mt-20 grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
          <div className="min-w-0">
            <h2 className={H}>{t("together")}</h2>
            {cfg.pairs && r.pairs.map((p) => <p key={p.a + p.b} className={cn(P, "mt-6")}><span className="font-display text-[1.35rem] text-[#F0D9A4]">{p.a} + {p.b}.</span> {p.text}</p>)}
            {cfg.cross && r.crossings.map((c, i) => <p key={i} className={cn(P, "mt-5")}>{c.text}</p>)}
            {cfg.time && !couture && n >= 3 && <p className={cn(P, "mt-5")}><span className="text-[#E3C98F]">{t("time")}</span> {r.time}.</p>}
          </div>
          {cfg.synthesis && r.synthesis && (
            <div className="self-start rounded-[22px] bg-black/28 p-6 sm:p-7">
              <p className="text-[16px] text-[#E3C98F]">{t("synthesis")}</p>
              <div className="mt-4 grid grid-cols-[84px_minmax(0,1fr)] gap-5">
                <span className="relative block w-full self-start overflow-hidden rounded-[8px] bg-[#F3EEE6]" style={{ aspectRatio: ratio }}><CardImage src={r.synthesis.img} alt="" sizes="84px" fit={contain ? "contain" : "cover"} /></span>
                <div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-tight"><CardName t={r.synthesis.name} /></h3><p className="mt-2 text-[16.5px] leading-relaxed text-white/85">{r.synthesis.text}</p></div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-white/65">{t("synthesisHow")}</p>
            </div>
          )}
        </section>
      )}
  </>;
  const whole = <>
      {r.whole.length > 0 && (
        <section id="whole" className="mt-16 scroll-mt-6 rounded-[28px] bg-[#FBF5EA] px-5 py-10 text-[#2A1A20] [color-scheme:light] sm:px-10 sm:py-14 lg:px-14">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div className="max-w-2xl"><h2 className="font-display text-[clamp(2.1rem,5.4vw,3.4rem)] leading-[1.02] text-balance">{t("whole.title")}</h2><p className="mt-4 text-[17.5px] leading-relaxed text-[#2A1A20]/80">{t(lay ? "layers.tale" : "whole.lead")}</p></div>
            <span aria-hidden className="flex">{r.cards.slice(0, 7).map((c, i) => <span key={i} className={cn("relative block w-12 overflow-hidden rounded-[5px] shadow-[0_8px_18px_-8px_rgba(0,0,0,.6)] sm:w-14", i > 0 && "-ml-4", c.rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={c.img} alt="" sizes="56px" fit={contain ? "contain" : "cover"} /></span>)}</span>
          </div>
          <div className="mt-10">{r.whole.map((c) => (
            <div key={c.k} className="grid gap-x-12 gap-y-3 border-t border-[#2A1A20]/15 py-7 lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)]">
              <h3 className="font-display text-[clamp(1.5rem,3.8vw,1.95rem)] leading-tight text-balance text-[#7A2A48]">{c.title}</h3>
              <div className="space-y-3.5">{c.text.map((x, i) => <p key={i} className="text-[17.5px] leading-[1.72]">{x}</p>)}</div>
            </div>
          ))}</div>
        </section>
      )}
  </>;
  const style = <>
      {cfg.bridge && (
        <section className="mt-20 rounded-[26px] border border-[#C9A46A]/45 bg-[linear-gradient(140deg,rgba(201,164,106,.16),rgba(0,0,0,.2))] p-6 sm:p-10">
          <h2 className={H}>{t(r.wearFirst ? "wear.title" : couture ? "toLife" : "toStyle")}</h2>
          <p className={cn(P, "mt-4 max-w-2xl")}>{t(r.wearFirst ? "wear.text" : couture ? "toLifeText" : "toStyleText")}</p>
          {!bridge ? <button type="button" onClick={() => setBridge(true)} className={cn(ROOM_BTN, "mt-7")}>{t(couture ? "toLifeBtn" : "toStyleBtn")}</button> : (
            <div className="hov-rise mt-8">
              {!couture && <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4">{swatches(r.look.palette, true)}<span className="text-[17px] text-white/85">{r.look.fabrics.join("; ")}</span></div>}
              <ul className="divide-y divide-white/15 border-y border-white/15">{r.cards.map((c, i) => <li key={i} className="grid gap-1.5 py-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8"><p className="text-[16px] text-[#E3C98F]">{c.pos}<span className="block font-display text-[1.3rem] leading-tight text-[#F3E9DD]"><CardName t={c.name} /></span></p><p className={P}>{couture ? c.text : c.style}</p></li>)}</ul>
              {!couture && <><p className={cn(P, "mt-6")}><span className="text-[#E3C98F]">{t("shadow")}:</span> {r.look.avoid}</p><Shop sign={r.look.sign} signs={signs} app={app} hit={() => count("piece")} /></>}
            </div>
          )}
        </section>
      )}

  </>;
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 pb-28 sm:px-8 lg:pt-14">
      <header className="max-w-3xl">
        <p className="text-[16px] text-[#E3C98F]">{r.spread.name}{!couture && r.topic !== "general" ? ` · ${t(`topics.${r.topic}`)}` : ""}</p>
        <h2 className="mt-2 font-display text-[clamp(2.2rem,6vw,3.9rem)] leading-[1.02] text-balance">{q || t(`${room}.done`)}</h2>
        {dl.kind && <DelicateNote kind={dl.kind} dark className="mt-6" />}
        <p className="mt-5 text-[19px] leading-relaxed text-white/90">{lay ? r.spread.name && t("layers.lead") : r.open}</p>
        {r.answer && <p className="mt-6 border-l-2 border-[#C9A46A] pl-5 font-display text-[clamp(1.4rem,3.6vw,1.9rem)] leading-snug">{r.answer.text}</p>}
        {lay === 0 && r.whole.length > 0 && n > 1 && <button type="button" onClick={() => document.getElementById("whole")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="mt-6 inline-flex min-h-12 items-center gap-2.5 text-[17px] underline decoration-[#C9A46A] underline-offset-[7px] hover:text-[#F0D9A4]">{t("whole.go")}<Icon name="arrow" className="h-4 w-4 rotate-90" /></button>}
      </header>
      {cfg.layers && <LayerBar at={lay} set={setLay} has={has} />}
      {lay > 0 && r.short && (
        <section id="layer-1" className={cn("mt-10 grid scroll-mt-6 grid-cols-[104px_minmax(0,1fr)] items-center gap-6 border-white/15 pt-9 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-12", lay === 1 && !r.wearFirst ? "border-t" : "border-y pb-9")}>
          <span className={cn("relative block w-full overflow-hidden rounded-[10px] bg-[#F3EEE6] shadow-[0_24px_50px_-22px_rgba(0,0,0,.9)]", r.cards[r.short.i]?.rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={r.cards[r.short.i]!.img} alt="" sizes="(min-width: 640px) 170px, 104px" fit={contain ? "contain" : "cover"} /></span>
          <p className="max-w-3xl font-display text-[clamp(1.5rem,4.4vw,2.7rem)] leading-[1.18] text-balance">{r.short.text}</p>
        </section>
      )}
      {r.wearFirst && style}
      {lay === 0 ? <>{cards}{together}</> : <>{lay >= 2 && story && <div id="layer-2" className="scroll-mt-6">{whole}{together}</div>}{lay >= 3 && <div id="layer-3" className="scroll-mt-6">{cards}</div>}</>}
      {see(3) && <>
      {r.more && (
        <section className="mt-20 max-w-3xl">
          <h2 className={H}>{r.more.title}</h2>
          <div className="mt-6 space-y-7">{r.more.rows.map((m) => <div key={m.title + m.text}>{m.title && <h3 className="font-display text-[1.5rem] leading-tight text-[#E3C98F]">{m.title}</h3>}<p className={cn(P, "mt-2")}>{m.text}</p></div>)}</div>
        </section>
      )}
      </>}
      {cfg.layers && signsOn && see(4) && <SymbolsLayer drawn={drawn} r={r} deck={deckSlug} ratio={ratio} contain={contain} />}
      <LayerNext at={lay} set={setLay} has={has} />
      {cfg.steps && !couture && r.steps.length > 0 && (
        <section className={cn("mt-20", !cfg.dates && "max-w-3xl")}>
          <h2 className={H}>{t("steps")}</h2>
          {cfg.dates ? <DatedSteps steps={r.steps} title={q || r.spread.name} app={app} /> : <ul className="mt-6 space-y-4">{r.steps.map((s) => <li key={s} className={cn(P, "flex gap-4")}><Icon name="check" className="mt-1.5 h-4.5 w-4.5 shrink-0 text-[#C9A46A]" />{s}</li>)}</ul>}
        </section>
      )}
      {couture && (
        <section className="mt-20 max-w-3xl">
          <h2 className={H}>{t("lookTitle")}</h2>
          <p className={cn(P, "mt-5")}>{r.look.words.join(", ")}</p>
          <div className="mt-6">{swatches(r.look.palette, true)}</div>
          <p className={cn(P, "mt-6")}>{r.look.fabrics.join("; ")}</p>
          <Shop sign={r.look.sign} signs={signs} app={app} hit={() => count("piece")} />
        </section>
      )}

      {lay === 0 && whole}
      {see(3) && !r.wearFirst && style}
      {see(2) && below}
      {onTopic && !couture && other && <OtherQuestion at={r.topic} onPick={onTopic} />}
      {home}
      <KeepReading onKept={() => count("saved")} dark kind={`room.${spread.id}`} question={q || undefined} cards={drawn.map((c) => (c.rev ? { n: c.n, rev: true } : { n: c.n }))} pos={r.cards.map((c) => c.pos)} className="mt-14" />
      <div className="mt-12 flex flex-wrap gap-3">
        <button type="button" onClick={onAgain} className={ROOM_BTN}>{t("again")}</button>
        <button type="button" onClick={onSame} className={ROOM_GHOST}>{t("same")}</button>
        <TarotPdfButton data={{ r, q: q || undefined, deck, at: made, note, outs, bridge, ratio }} />
      </div>
      <p className="mt-10 max-w-2xl text-[15px] leading-relaxed text-white/60">{t("note")}</p>
    </div>
  );
}

function Shop({ sign, signs, app, hit }: { sign: string | null; signs: Record<string, string>; app?: boolean; /** The cards that led to the shop. */ hit: () => void }) {
  const t = useTranslations("TarotRoom");
  if (!sign) return null;
  return <Link href={`/shop?venus=${sign}`} onClick={hit} target={app ? "_blank" : undefined} className="mt-7 inline-flex min-h-12 items-center gap-2.5 text-[17px] underline decoration-[#C9A46A] underline-offset-[7px] hover:text-[#F0D9A4]">{t("shop", { sign: signs[sign] ?? sign })}<Icon name="arrow" className="h-4 w-4" /></Link>;
}

/** G43 (switch «otherQuestion»): the cards stay, the question turns: the same spread read for love, work, money or oneself. */
function OtherQuestion({ at, onPick }: { at: Topic; onPick: (t: Topic) => void }) {
  const t = useTranslations("TarotRoom"), [busy, setBusy] = useState<Topic | null>(null), was = useRef(at);
  useEffect(() => { setBusy(null); }, [at]);
  return (
    <section aria-labelledby="other-q" className="mt-16 border-t border-white/15 pt-9">
      <h3 id="other-q" className="font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-tight">{t("other.title")}</h3>
      <p className="mt-2 max-w-2xl text-[16.5px] leading-relaxed text-white/75">{t("other.text")}</p>
      <div role="group" aria-labelledby="other-q" className="mt-5 flex flex-wrap gap-2.5">{TOPICS.map((k) => (
        <button key={k} type="button" aria-pressed={at === k} disabled={!!busy} onClick={() => { if (k === at) return; setBusy(k); track("room.other"); onPick(k); window.setTimeout(() => setBusy(null), 6000); }}
          className={cn("min-h-12 rounded-full border px-5 text-[16.5px] transition-colors disabled:opacity-70", at === k ? "border-[#C9A46A] bg-[#C9A46A]/20 text-[#F6E3B8]" : "border-white/25 hover:border-white/60", busy === k && "animate-pulse")}>{t(`topics.${k}`)}</button>))}</div>
      {at !== was.current && <p role="status" className="mt-4 text-[16px] text-[#E3C98F]">{t("other.now", { t: t(`topics.${at}`) })}</p>}
    </section>
  );
}
