"use client";
// D25 (switch «answerDeck»): a deck written by the visitor. She writes the answers (or starts from three collections of twelve), then
// shuffles and draws. The cards are kept with useItems («answer»): in her account, or on this phone. Texts: messages › AnswerDeck.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, INPUT, Kept, lineOf, Opening } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { newRef, useItems } from "@/lib/my-items";
import { track } from "@/lib/track";

type Card = { t: string; set?: string };
const SETS = ["wear", "doubt", "brave"] as const, N = Array.from({ length: 12 }, (_, i) => i + 1), MAX = 120, LONG = 110;
const BACKS = { plum: ["#5B1F3F", "#2A0C1E"], night: ["#24325E", "#0D1230"], gold: ["#B98E4A", "#6E4C1C"], rose: ["#C98292", "#7E3F52"] } as const;
type BackKey = keyof typeof BACKS;
const KEY = "hov.answers.back";

function Back({ k, className }: { k: BackKey; className?: string }) {
  return <span aria-hidden className={cn("absolute inset-0 grid place-items-center rounded-[14px] ring-1 ring-[#C9A46A]/60 ring-inset", className)} style={{ background: `radial-gradient(90% 70% at 50% 30%, ${BACKS[k][0]}, ${BACKS[k][1]})` }}><span className="absolute inset-[7%] rounded-[9px] border border-[#E8CB8F]/45" /><Icon name="star" className="h-[22%] w-[22%] text-[#E8CB8F]" /></span>;
}

export function AnswerDeck({ app }: { app?: boolean }) {
  const t = useTranslations("AnswerDeck"), id = useId(), { items, put, drop, where, signed } = useItems<Card>("answer"), line = lineOf(app), timer = useRef(0);
  const [q, setQ] = useState(""), [now, setNow] = useState<{ ref: string; t: string; q: string } | null>(null), [busy, setBusy] = useState(false), [turned, setTurned] = useState(false);
  const [text, setText] = useState(""), [dup, setDup] = useState(false), [edit, setEdit] = useState<{ ref: string; t: string } | null>(null), [back, setBack] = useState<BackKey>("plum");
  useEffect(() => { try { const k = localStorage.getItem(KEY); if (k && k in BACKS) setBack(k as BackKey); } catch { /* private mode */ } return () => window.clearTimeout(timer.current); }, []);
  const list = items ?? [], full = list.length >= MAX, same = (s: string) => s.trim().toLocaleLowerCase();
  const draw = () => {
    if (list.length < 3 || busy) return;
    const pool = list.filter((x) => x.ref !== now?.ref), x = pool[Math.floor(Math.random() * pool.length)]!;
    setBusy(true); setTurned(false); track("answers.draw");
    timer.current = window.setTimeout(() => { setNow({ ref: x.ref, t: x.data.t, q: q.trim() }); setBusy(false); timer.current = window.setTimeout(() => setTurned(true), 120); }, 1150);
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault(); const s = text.trim().slice(0, LONG);
    if (!s || full) return;
    if (list.some((x) => same(x.data.t) === same(s))) return setDup(true);
    void put(newRef(), { t: s }); setText(""); setDup(false);
  };
  const has = (k: string) => list.some((x) => x.data.set === k);
  const addSet = async (k: (typeof SETS)[number]) => { const free = MAX - list.length; for (const i of N.slice(0, free)) { const s = t(`set.${k}.${i}` as "set.wear.1"); if (!list.some((x) => same(x.data.t) === same(s))) await put(`${k}-${i}`, { t: s, set: k }); } };
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow={BACKS[back][0]} art={
        <div className="mx-auto w-[min(62vw,250px)] [perspective:1200px]" aria-live="polite">
          <div className={cn("relative aspect-[2/3] transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none", turned && "[transform:rotateY(180deg)]")}>
            <div className="absolute inset-0 [backface-visibility:hidden]">{[2, 1, 0].map((i) => <span key={i} className={cn("absolute inset-0 transition-transform duration-300", busy && i === 1 && "animate-[hov-cut_.55s_ease-in-out_2]", busy && i === 2 && "animate-[hov-cut_.55s_ease-in-out_2_reverse]")} style={{ transform: `translate(${i * 5}px, ${i * 4}px)` }}><Back k={back} /></span>)}</div>
            <div className="absolute inset-0 grid place-items-center rounded-[14px] bg-[#F7F1E7] p-6 text-center text-[#2A1420] ring-1 ring-[#C9A46A] ring-inset [backface-visibility:hidden] [transform:rotateY(180deg)]">{now && <p className={cn("font-display leading-snug text-balance", now.t.length > 60 ? "text-[1.25rem]" : "text-[1.65rem]")}>{now.t}</p>}</div>
          </div>
          {now?.q && turned && <p className="mt-6 text-center text-[15.5px] text-white/75">{t("youAsked")}: «{now.q}»</p>}
        </div>}>
        <form onSubmit={(e) => { e.preventDefault(); draw(); }} className="mt-9 max-w-xl">
          <label htmlFor={`${id}q`} className="text-[15px] text-white/80">{t("ask")}</label>
          <input id={`${id}q`} value={q} onChange={(e) => setQ(e.target.value.slice(0, 120))} placeholder={t("askPh")} autoComplete="off" className={INPUT} />
          <button type="submit" disabled={list.length < 3 || busy} className={cn(GOLD_BTN, "mt-6 disabled:cursor-not-allowed disabled:opacity-45")}>{t(now ? "again" : "draw")}</button>
          {items && list.length < 3 && <p className="mt-3 text-[15.5px] text-white/75">{t("need")}</p>}
        </form>
      </Opening>

      <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
        <section>
          <h2 className={H2}>{t("write")}</h2>
          <form onSubmit={add} className="mt-5">
            <label htmlFor={`${id}t`} className="sr-only">{t("write")}</label>
            <textarea id={`${id}t`} rows={3} value={text} onChange={(e) => { setText(e.target.value.slice(0, LONG)); setDup(false); }} placeholder={t("writePh")} className={cn("block w-full rounded-2xl border bg-transparent p-4 text-[17.5px] leading-relaxed outline-none placeholder:opacity-50 focus:border-gold", line)} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4"><p className={cn("text-[15px]", dup ? "text-gold" : "opacity-70")} role={dup ? "alert" : undefined}>{dup ? t("dup") : full ? t("full") : t("left", { n: LONG - text.length })}</p><button type="submit" disabled={!text.trim() || full} className={GOLD_BTN}>{t("add")}</button></div>
          </form>
          <p className="mt-6 text-[16px] leading-relaxed opacity-80">{t("tip")}</p>
        </section>
        <section>
          <h2 className="font-display text-[1.8rem] leading-tight">{t("sets")}</h2>
          <ul className={cn("mt-5 border-b", line)}>{SETS.map((k) => { const h = has(k); return (
            <li key={k} className={cn("flex items-center justify-between gap-5 border-t py-4", line)}><div className="min-w-0"><p className="font-display text-[1.35rem] leading-tight">{t(`set.${k}.n`)}</p><p className="mt-1 text-[15.5px] opacity-75">«{t(`set.${k}.1`)}»</p></div>
              <button type="button" disabled={!items || h || full} onClick={() => void addSet(k)} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-current/30 px-5 text-[16px] transition-colors hover:border-current disabled:opacity-60">{h && <Icon name="check" className="h-4 w-4 text-gold" />}{t(h ? "setIn" : "setAdd")}</button></li>); })}</ul>
          <p id={`${id}b`} className="mt-8 text-[16px] opacity-80">{t("back")}</p>
          <div role="radiogroup" aria-labelledby={`${id}b`} className="mt-3 flex gap-3">{(Object.keys(BACKS) as BackKey[]).map((k) => <button key={k} type="button" role="radio" aria-checked={back === k} aria-label={t(`backs.${k}`)} onClick={() => { setBack(k); try { localStorage.setItem(KEY, k); } catch { /* private mode */ } }} className={cn("relative h-24 w-16 rounded-[14px] transition-transform", back === k ? "-translate-y-1 ring-2 ring-gold ring-offset-4 ring-offset-transparent" : "opacity-80 hover:opacity-100")}><Back k={k} /></button>)}</div>
        </section>
      </div>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-4"><h2 className={H2}>{t("mine")}</h2>{list.length > 0 && <p className="text-[16px] opacity-75">{t("count", { n: list.length })}</p>}</div>
        {items && !list.length ? <p className="mt-5 max-w-xl text-[17px] leading-relaxed opacity-85">{t("empty")}</p> : (
          <ul className={cn("mt-6 border-b", line)}>{list.map((x) => (
            <li key={x.ref} className={cn("border-t py-3.5", line)}>{edit?.ref === x.ref ? (
              <form onSubmit={(e) => { e.preventDefault(); const s = edit.t.trim(); if (s) void put(x.ref, { ...x.data, t: s }); setEdit(null); }} className="flex flex-wrap items-center gap-3"><input aria-label={t("edit")} autoFocus value={edit.t} onChange={(e) => setEdit({ ...edit, t: e.target.value.slice(0, LONG) })} className={cn("h-12 min-w-0 flex-1 basis-64 rounded-xl border bg-transparent px-4 text-[17px] outline-none focus:border-gold", line)} /><button type="submit" className="min-h-12 px-2 text-[16px] text-gold underline underline-offset-4">{t("save")}</button><button type="button" onClick={() => setEdit(null)} className="min-h-12 px-2 text-[16px] opacity-75">{t("cancel")}</button></form>
            ) : (
              <div className="flex items-center justify-between gap-4"><p className="min-w-0 text-[17px] leading-snug">{x.data.t}</p><div className="flex shrink-0"><button type="button" aria-label={`${t("edit")}: ${x.data.t}`} onClick={() => setEdit({ ref: x.ref, t: x.data.t })} className="grid h-11 w-11 place-items-center rounded-full opacity-70 hover:opacity-100"><Icon name="edit" className="h-4.5 w-4.5" /></button><button type="button" aria-label={`${t("remove")}: ${x.data.t}`} onClick={() => void drop(x.ref)} className="grid h-11 w-11 place-items-center rounded-full opacity-70 hover:opacity-100"><Icon name="trash" className="h-4.5 w-4.5" /></button></div></div>)}</li>))}</ul>)}
        <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/answers" : "/tarot/answers"} className="mt-6" />
      </section>
    </div>
  );
}
