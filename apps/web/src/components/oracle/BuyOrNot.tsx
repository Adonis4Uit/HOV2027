"use client";
// C24 (switch «buyOrNot»): three cards before a purchase, desire, need and a year from now. On /tarot/buy, in the HOV APP and on the page of a piece.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { GOLD_BTN, H2, INPUT, lineOf } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { type Laid, Opening, useCardName } from "@/components/mine/kit";
import { drawCards } from "@/components/tarot/useFullDeck";
import { cn } from "@/lib/cn";
import { track } from "@/lib/track";
import { Flip } from "./Flip";

const P = ["d", "n", "f"] as const;
/** What each card thinks of the purchase in each place: 1 yes, 0 neither, -1 no. Same meaning as the sentences «c.<card>.<place>». */
const LEAN: Record<number, [number, number, number]> = { 1: [1, 1, 1], 2: [0, -1, -1], 3: [1, 1, 1], 4: [-1, 1, 1], 5: [-1, 1, 0], 6: [1, 0, 1], 7: [1, 1, 1], 8: [1, 0, 1], 9: [1, 0, -1], 10: [-1, 1, 0], 11: [1, 1, 1], 12: [0, 0, -1], 13: [1, -1, 1], 14: [1, 1, 1], 15: [-1, -1, -1], 16: [-1, -1, -1], 17: [1, 1, 1], 18: [0, -1, -1], 19: [1, 1, 1], 20: [0, 1, 1], 21: [1, 1, 1], 22: [0, -1, 1] };
const verdict = (cards: Laid[]) => { const n = cards.reduce((a, c, i) => a + LEAN[c.n]![i]!, 0); return n >= 2 ? "yes" : n < 0 ? "no" : "wait"; };

function Table({ cards, small, app, onAgain, name }: { cards: Laid[]; small?: boolean; app?: boolean; onAgain: () => void; name?: string }) {
  const t = useTranslations("BuyOrNot"), { name: cardName } = useCardName(), [open, setOpen] = useState<number[]>([]), all = open.length === 3, v = verdict(cards), end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (all) { track(`buyornot.${v}`); end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); } }, [all, v]);
  return (
    <div>
      {name && <p className="font-display text-[clamp(1.6rem,4.6vw,2.4rem)] leading-tight">{name}</p>}
      {!all && <p className={cn("text-[17px] leading-relaxed opacity-80", name && "mt-2")}>{t("tap")}</p>}
      <ol className={cn("mt-7 grid gap-x-6 gap-y-8", small ? "grid-cols-1" : "md:grid-cols-3 md:gap-x-10")}>
        {P.map((k, i) => { const up = open.includes(i), c = cards[i]!; return (
          <li key={k} className={cn("grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-5", small ? "sm:grid-cols-[8rem_minmax(0,1fr)]" : "md:block")}>
            <Flip c={c} up={up} label={t("turn", { name: t(`p.${k}`) })} onTurn={() => setOpen((x) => [...x, i])} mark={i + 1} sizes="(min-width: 768px) 260px, 40vw" className={cn(!small && "md:max-w-[250px]")} />
            <div className={cn("min-w-0", !small && "md:mt-6")}><h3 className="font-display text-[1.7rem] leading-tight">{t(`p.${k}`)}</h3>{up && <div aria-live="polite" className="animate-[hov-fade-in_.6s_.25s_both]"><p className="mt-1 text-[15.5px] text-gold">{cardName(c)}</p><p className="mt-2 text-[17px] leading-relaxed">{t(`c.${c.n}.${k}` as "c.1.d")}</p></div>}</div>
          </li>); })}
      </ol>
      {all && <div ref={end} className={cn("mt-10 animate-[hov-fade-in_.6s_.5s_both] border-t pt-8", lineOf(app))} aria-live="polite">
        <p className="text-[16px] opacity-75">{t("says")}</p>
        <p className="mt-1 font-display text-[clamp(2.3rem,7vw,4.4rem)] leading-[0.98] text-gold">{t(v)}</p>
        <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed">{t(`${v}X`)}</p>
        <button type="button" onClick={onAgain} className="mt-5 inline-flex min-h-12 items-center text-left text-[16.5px] underline underline-offset-[6px]">{t("again")}</button>
        <p className="mt-5 text-[14.5px] opacity-65">{t("note")}</p>
      </div>}
    </div>
  );
}

export function BuyOrNot({ app }: { app?: boolean }) {
  const t = useTranslations("BuyOrNot"), id = useId(), [what, setWhat] = useState(""), [laid, setLaid] = useState<{ k: number; cards: Laid[]; name: string } | null>(null), box = useRef<HTMLElement>(null);
  const lay = (e: React.FormEvent) => { e.preventDefault(); track("buyornot.lay"); setLaid({ k: Date.now(), name: what.trim(), cards: drawCards(22, 3).map((c) => ({ n: c.n })) }); window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening pic="buy" title={t("title")} lead={t("lead")} glow="#4b2a18">
        <form onSubmit={lay} className="mt-8 max-w-xl"><label htmlFor={id} className="text-[15px] text-white/80">{t("what")}</label><input id={id} value={what} maxLength={80} placeholder={t("ph")} onChange={(e) => setWhat(e.target.value)} className={INPUT} /><button type="submit" className={cn(GOLD_BTN, "mt-5")}>{t("go")}<Icon name="arrow" className="h-4 w-4" /></button></form>
      </Opening>
      {laid && <section ref={box} className="scroll-mt-28"><Table key={laid.k} cards={laid.cards} name={laid.name} app={app} onAgain={() => { setLaid(null); setWhat(""); window.scrollTo({ top: 0, behavior: "smooth" }); window.setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }), 500); }} /></section>}
      {!laid && <section className="grid grid-cols-3 gap-x-4 md:gap-x-12">{P.map((k, i) => <div key={k} className={cn("border-t pt-5", lineOf(app))}><span className="font-display text-[1.6rem] text-gold">{i + 1}</span><h2 className={cn(H2, "mt-1 !text-[1.3rem] md:!text-[1.9rem]")}>{t(`p.${k}`)}</h2></div>)}</section>}
    </div>
  );
}

/** The three cards on the page of a piece, small, in the list of its tools. */
export function BuyAsk() {
  const t = useTranslations("BuyOrNot"), [cards, setCards] = useState<Laid[] | null>(null), deal = () => setCards(drawCards(22, 3).map((c) => ({ n: c.n })));
  return (
    <details className="group border-t border-hairline" onToggle={(e) => { if (e.currentTarget.open && !cards) { deal(); track("buyornot.piece"); } }}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[15px] [&::-webkit-details-marker]:hidden"><span>{t("title")}</span><span className="shrink-0 text-[14px] text-gold">{t("open")}</span></summary>
      <div className="pt-1 pb-7">{cards && <Table key={cards.map((c) => c.n).join()} cards={cards} small onAgain={deal} />}</div>
    </details>
  );
}
