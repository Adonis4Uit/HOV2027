"use client";
// C25 (switch «yearCards»): twelve cards drawn at the turn of the year. They lie face down; each month its own can be turned, and gets one line of notes.
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, Kept, lineOf, Opening, useCardName } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { type Item, useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { Flip } from "./Flip";

type Year = { cards: number[]; /** The months turned by hand while they lasted. */ open?: number[]; notes?: Record<string, string> };
/** Every month draws from the whole pack again, so a card can come back (twice at most). */
const draw = () => { const out: number[] = []; while (out.length < 12) { const n = 1 + Math.floor(Math.random() * 22); if (out.filter((x) => x === n).length < 2 && out.at(-1) !== n) out.push(n); } return out; };
const good = (x?: Item<Year>) => (x && Array.isArray(x.data.cards) && x.data.cards.length === 12 && x.data.cards.every((n) => n >= 1 && n <= 22) ? x : undefined);

export function YearCards({ app }: { app?: boolean }) {
  const t = useTranslations("YearCards"), tm = useTranslations("Mine"), f = useFormatter(), id = useId(), { arcanum, lang, name } = useCardName(), { items, put, where, signed } = useItems<Year>("year_cards"), line = lineOf(app), box = useRef<HTMLElement>(null);
  const [now, setNow] = useState<{ y: number; m: number; d: number } | null>(null), [pick, setPick] = useState<number | null>(null), [note, setNote] = useState<string | null>(null), [state, setState] = useState<"" | "ok" | "bad">("");
  useEffect(() => { const d = new Date(); setNow({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }); }, []);
  const month = (m: number, how: "long" | "short" = "long") => f.dateTime(new Date(Date.UTC(2026, m - 1, 15)), { month: how, timeZone: "UTC" }), day1 = (y: number, m: number) => f.dateTime(new Date(Date.UTC(y, m - 1, 1, 12)), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const of = (y: number) => good(items?.find((x) => x.ref === String(y))), turn = !!now && now.m === 12 && now.d >= 15, cur = now ? of(now.y) : undefined, next = now ? of(now.y + 1) : undefined;
  // The year she can draw now: from 15 December the next one, before that this one.
  const target = now ? (turn ? now.y + 1 : now.y) : 0, can = !!items && !!now && !of(target);
  const lay = async () => { setState(""); if (await put(String(target), { cards: draw() }, new Date().toISOString())) track("yearcards.lay"); else setState("bad"); };
  const isOpen = (x: Item<Year>, m: number) => !!now && (Number(x.ref) < now.y || (Number(x.ref) === now.y && (m < now.m || (m === now.m && !!x.data.open?.includes(m)))));
  const sel = cur && now ? (pick ?? now.m) : null, up = !!cur && sel !== null && isOpen(cur, sel), n = cur && sel ? cur.data.cards[sel - 1]! : 0, a = n ? arcanum(n) : null;
  const flip = async () => { if (!cur || !now) return; track("yearcards.turn"); if (!(await put(cur.ref, { ...cur.data, open: [...(cur.data.open ?? []), now.m] }, cur.at))) setState("bad"); };
  const keep = async (e: React.FormEvent) => { e.preventDefault(); if (!cur || !sel) return; const x = (note ?? cur.data.notes?.[sel] ?? "").trim().slice(0, 200), notes = { ...cur.data.notes }; if (x) notes[sel] = x; else delete notes[sel]; setState((await put(cur.ref, { ...cur.data, notes }, cur.at)) ? "ok" : "bad"); };
  const months = Array.from({ length: 12 }, (_, i) => i + 1), again = cur && sel && up ? months.filter((m) => cur.data.cards[m - 1] === n && isOpen(cur, m)) : [];
  const table = (x: Item<Year>, live = false) => (
    <ol className="mt-8 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-6 lg:grid-cols-6 lg:gap-y-9">{months.map((m) => { const o = isOpen(x, m), on = live && m === sel, mine = live && !!now && m === now.m, c = <Flip c={{ n: x.data.cards[m - 1]! }} up={o} label={t("closed", { month: month(m) })} mark={m} sizes="(min-width: 1024px) 180px, 30vw" className={cn("rounded-[10px]", on && "outline-3 outline-offset-4 outline-[#C9A46A]", live && !o && !mine && "brightness-75 saturate-50")} />; return (
      <li key={m}>{live && (o || mine) ? <button type="button" aria-pressed={on} aria-label={o ? `${month(m)}. ${name({ n: x.data.cards[m - 1]! })}` : t("turn", { month: month(m) })} onClick={() => { setPick(m); setNote(null); setState(""); box.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="block w-full">{c}</button> : c}<p className="mt-3 text-center text-[16px] first-letter:uppercase">{month(m)}</p></li>); })}</ol>
  );
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="year" title={t("title")} lead={t("lead")} glow="#1f2f52">
        {now && items && <>
          {can ? <button type="button" onClick={() => void lay()} className={cn(GOLD_BTN, "mt-8")}>{t("lay", { year: target })}<Icon name="arrow" className="h-4 w-4" /></button> : !turn && <p className="mt-8 font-display text-[1.6rem] leading-snug text-[#E8CB8F]">{t("soon", { year: now.y + 1 })}</p>}
          {state === "bad" && <p role="alert" className="mt-4 text-[16px]">{tm("failed")}</p>}
          <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/year-cards" : "/tarot/year"} className="mt-6" />
        </>}
      </Opening>

      {next && now && <section><h2 className={H2}>{t("yearT", { year: now.y + 1 })}</h2><p className="mt-4 text-[17.5px] opacity-80">{t("firstOpen", { date: day1(now.y + 1, 1) })}</p>{table(next)}{turn && <button type="button" onClick={() => void lay()} className="mt-8 min-h-12 text-[16.5px] underline underline-offset-[6px] opacity-80 hover:opacity-100">{t("again")}</button>}</section>}

      {cur && now && sel && a && <section ref={box} className="scroll-mt-28">
        <div className="grid items-center gap-x-16 gap-y-8 md:grid-cols-[minmax(0,3fr)_minmax(0,6fr)]">
          <Flip key={sel} c={{ n }} up={up} label={t("turn", { month: month(sel) })} onTurn={() => void flip()} mark={sel} sizes="(min-width: 768px) 330px, 60vw" className="mx-auto w-[62%] max-w-[330px] md:w-full" />
          <div className="min-w-0" aria-live="polite">
            <h2 className={H2}>{t("now", { month: month(sel) })}</h2>
            {!up ? <button type="button" onClick={() => void flip()} className={cn(GOLD_BTN, "mt-7")}>{t("turnNow")}</button> : <div className="animate-[hov-fade-in_.6s_.2s_both]">
              <p className="mt-3 text-[17px] text-gold"><CardName t={name({ n })} /></p>
              <p className="mt-5 font-display text-[clamp(1.6rem,4.4vw,2.4rem)] leading-[1.14] text-balance">{t(`c.${n}` as "c.1")}</p>
              <dl className="mt-7 grid gap-x-10 gap-y-5 text-[17px] leading-relaxed lg:grid-cols-2"><div><dt className="text-[15.5px] text-gold">{t("wear")}</dt><dd>{a.style[lang]}</dd></div><div><dt className="text-[15.5px] text-gold">{t("trap")}</dt><dd>{a.shadow[lang]}</dd></div></dl>
              {again.length > 1 && <p className={cn("mt-6 border-t pt-5 text-[17px] leading-relaxed", line)}>{t("twice", { months: f.list(again.map((m) => month(m)), { type: "conjunction" }) })}</p>}
              <form onSubmit={(e) => void keep(e)} className="mt-7"><label htmlFor={id} className="text-[15.5px] opacity-75">{t("noteT")}</label><div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end"><input id={id} value={note ?? cur.data.notes?.[sel] ?? ""} maxLength={200} placeholder={t("notePh")} onChange={(e) => { setNote(e.target.value); setState(""); }} className={cn("h-14 w-full min-w-0 border-b-2 bg-transparent font-display text-[1.3rem] outline-none placeholder:text-current placeholder:opacity-40 focus:border-[#C9A46A]", app ? "border-white/25" : "border-ink/25")} /><button type="submit" className={GOLD_BTN}>{t(state === "ok" ? "saved" : "save")}{state === "ok" && <Icon name="check" className="h-4 w-4" />}</button></div></form>
            </div>}
            {sel === now.m && now.m < 12 && <p className="mt-6 text-[16px] opacity-70">{t("nextOpen", { date: day1(now.y, now.m + 1) })}</p>}
          </div>
        </div>
      </section>}
      {cur && now && <section><h2 className={H2}>{t("yearT", { year: now.y })}</h2>{table(cur, true)}</section>}
    </div>
  );
}
