"use client";
// C26 (switch «courtPeople»): the sixteen court cards as people one knows: how to spot them, what they wear, how to talk to them. Names can be written on the cards.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, Kept, lineOf, MiniCard, Opening } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { minorName, minorSlug, SUITS, type Suit } from "@/lib/minor";
import { useFullDeck } from "@/components/tarot/useFullDeck";
import { useItems } from "@/lib/my-items";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

const RANKS = [11, 12, 13, 14] as const;
type Rank = (typeof RANKS)[number];
type Pick = { s: Suit; r: Rank };
const cardNo = (p: Pick) => 23 + SUITS.indexOf(p.s) * 14 + p.r - 1;

function Choice<T extends string | number>({ legend, name, list, value, set, label, app }: { legend: string; name: string; list: readonly T[]; value: T | null; set: (x: T) => void; label: (x: T) => string; app?: boolean }) {
  return <fieldset><legend className="font-display text-[1.55rem] leading-tight">{legend}</legend><div className="mt-4 grid gap-2">{list.map((x) => <label key={x} className={cn("flex min-h-14 cursor-pointer items-center rounded-2xl border px-5 py-2.5 text-[16.5px] leading-snug transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold", value === x ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : cn(lineOf(app), "hover:border-[#C9A46A]"))}><input type="radio" name={name} checked={value === x} onChange={() => set(x)} className="sr-only" />{label(x)}</label>)}</div></fieldset>;
}

export function CourtPeople({ app }: { app?: boolean }) {
  const t = useTranslations("CourtPeople"), tm = useTranslations("Mine"), id = useId(), lang = pickLang(useLocale()), { load } = useFullDeck(lang), { items, put, drop, where, signed } = useItems<{ name: string }>("court"), box = useRef<HTMLElement>(null), line = lineOf(app);
  const [a, setA] = useState<Suit | null>(null), [r, setR] = useState<Rank | null>(null), [p, setP] = useState<Pick>({ s: "cups", r: 13 }), [me, setMe] = useState<Pick | null>(null), [text, setText] = useState<string | null>(null), [state, setState] = useState<"" | "ok" | "bad">("");
  useEffect(() => { void load(); }, [load]);
  const go = (x: Pick, move = true) => { setP(x); setText(null); setState(""); if (move) window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const answer = (s: Suit | null, k: Rank | null) => { setA(s); setR(k); if (s && k) { const x = { s, r: k }; setMe(x); track("court.me"); go(x); } };
  const ref = minorSlug(p.s, p.r), who = (x: Pick) => items?.find((i) => i.ref === minorSlug(x.s, x.r))?.data.name, k = `c.${p.s}.${p.r}` as "c.cups.11", mine = !!me && me.s === p.s && me.r === p.r;
  const keep = async (e: React.FormEvent) => { e.preventDefault(); const x = (text ?? who(p) ?? "").trim().slice(0, 40); if (!x) { await drop(ref); setText(null); return setState(""); } setState((await put(ref, { name: x })) ? "ok" : "bad"); track("court.name"); };
  const circle = SUITS.flatMap((s) => RANKS.map((q) => ({ s, r: q }))).filter((x) => who(x));
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow="#4a2340" art={<div aria-hidden className="mx-auto flex w-full max-w-[420px] justify-center">{([["wands", 14, -9], ["cups", 13, -2], ["pentacles", 11, 5], ["swords", 12, 12]] as const).map(([s, q, deg], i) => <span key={s} className={cn("block w-[34%]", i > 0 && "-ml-[11%]")} style={{ transform: `rotate(${deg}deg) translateY(${Math.abs(i - 1.5) * 9}px)` }}><MiniCard c={{ n: cardNo({ s, r: q }) }} sizes="150px" alt={false} /></span>)}</div>} />

      <section><h2 className={H2}>{t("findT")}</h2><div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2"><Choice app={app} legend={t("q1")} name={`${id}a`} list={SUITS} value={a} set={(x) => answer(x, r)} label={(x) => t(`a.${x}`)} /><Choice app={app} legend={t("q2")} name={`${id}b`} list={RANKS} value={r} set={(x) => answer(a, x)} label={(x) => t(`b.${x}`)} /></div></section>

      <section ref={box} className="scroll-mt-28 rounded-[26px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-10 lg:p-14" aria-live="polite">
        <div className="grid items-start gap-x-14 gap-y-8 md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]">
          <div className="mx-auto w-[58%] max-w-[280px] md:w-full"><MiniCard key={ref} c={{ n: cardNo(p) }} sizes="280px" /></div>
          <div className="min-w-0">
            <p className="text-[16.5px] text-[#8a5a2c]">{mine ? t("you") : minorName(p.s, p.r)[lang]}</p>
            <h2 className="mt-1.5 font-display text-[clamp(2rem,5.6vw,3.4rem)] leading-[1.03] text-balance">{t(`${k}.n`)}</h2>
            {who(p) && <p className="mt-3 font-display text-[1.5rem] text-[#8a5a2c] [overflow-wrap:anywhere]">{t("is", { name: who(p)! })}</p>}
            <dl className="mt-7 space-y-5 text-[17.5px] leading-relaxed">{(["know", "wear", "say"] as const).map((x) => <div key={x}><dt className="text-[15.5px] text-[#8a5a2c]">{t(`f.${x}`)}</dt><dd>{t(`${k}.${x}`)}</dd></div>)}</dl>
            <form onSubmit={(e) => void keep(e)} className="mt-8 border-t border-black/15 pt-7"><label htmlFor={`${id}n`} className="text-[16px]">{t("other")}</label><div className="mt-2 flex flex-col gap-3 sm:flex-row"><input id={`${id}n`} value={text ?? who(p) ?? ""} maxLength={40} placeholder={t("otherPh")} onChange={(e) => { setText(e.target.value); setState(""); }} className="h-14 w-full min-w-0 rounded-xl border border-black/25 bg-white/70 px-4 text-[17px] outline-none focus:border-[#8a6a3a] sm:max-w-xs" /><button type="submit" className={GOLD_BTN}>{t(state === "ok" ? "kept" : "keep")}{state === "ok" && <Icon name="check" className="h-4 w-4" />}</button></div>{state === "bad" && <p role="alert" className="mt-3 text-[16px]">{tm("failed")}</p>}</form>
            {!app && <Link href={`/tarot/${ref}`} className="mt-5 inline-flex min-h-12 items-center text-[16.5px] underline underline-offset-[6px]">{t("card")}</Link>}
          </div>
        </div>
      </section>

      <section><h2 className={H2}>{t("pick")}</h2>
        <ul className="mt-8 grid grid-cols-4 gap-x-2.5 gap-y-6 sm:gap-x-5 md:grid-cols-8 md:gap-y-9">{SUITS.flatMap((s) => RANKS.map((q) => { const x = { s, r: q }, on = p.s === s && p.r === q; return (
          <li key={s + q}><button type="button" aria-pressed={on} onClick={() => go(x)} aria-label={`${minorName(s, q)[lang]}. ${t(`c.${s}.${q}.n`)}${who(x) ? `. ${who(x)}` : ""}`} className="group block w-full text-left outline-offset-4"><MiniCard c={{ n: cardNo(x) }} sizes="(min-width: 768px) 130px, 22vw" alt={false} className={cn("transition-transform duration-300 group-hover:-translate-y-1.5 motion-reduce:transition-none", on && "ring-[3px] ring-[#C9A46A]")} />{who(x) && <span className="mt-2 block text-center font-display text-[1.05rem] leading-tight text-gold [overflow-wrap:anywhere]">{who(x)}</span>}</button></li>); }))}</ul>
      </section>

      {circle.length > 0 && <section><h2 className={H2}>{t("circleT")}</h2><p className="mt-3 text-[16.5px] opacity-75">{t("circleX")}</p><ul className={cn("mt-7 border-b", line)}>{circle.map((x) => <li key={x.s + x.r} className={cn("border-t", line)}><button type="button" onClick={() => go(x)} className="flex min-h-16 w-full flex-wrap items-baseline gap-x-4 py-4 text-left"><span className="font-display text-[1.5rem] leading-tight text-gold [overflow-wrap:anywhere]">{who(x)}</span><span className="text-[17px]">{t(`c.${x.s}.${x.r}.n`)}</span></button></li>)}</ul><Kept signed={signed} where={where} app={app} here={app ? "/hovapp/court" : "/tarot/court"} className="mt-5" /></section>}
    </div>
  );
}
