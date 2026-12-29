"use client";
/** N102, inside the lobby of the live table: moving a meeting (H4), the waiting list (H5), three readings at one price (H6). */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { ROOM_BTN, ROOM_GHOST } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import { liveSlots } from "@/lib/live";
import { call, type LiveExtra, type Pack, type PackPrice, type Part, type Wait, why } from "@/lib/live-extra";
import type { Payment } from "@/lib/settings";
import type { StaffCard } from "@/lib/staff";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

const ZONE = "Europe/Warsaw", dayOf = (at: string) => new Date(at).toLocaleDateString("sv-SE", { timeZone: ZONE }), hourOf = (at: string) => new Date(at).toLocaleTimeString("sv-SE", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" });
const SEL = "mt-2 min-h-13 w-full rounded-[16px] border border-white/25 bg-[#170b14]/80 px-4 text-[17px] outline-none focus:border-[#C9A46A] [&>option]:bg-[#241020]", LINK = "min-h-11 underline underline-offset-4";

/** H4: another day and hour for a meeting already booked, without writing to anybody, as long as the rules of the table allow it. */
export function MoveTime({ code, at, x, days, onDone }: { code: string; at: string; x: LiveExtra; days: number; onDone: () => void }) {
  const t = useTranslations("LiveDates"), loc = useLocale(), [open, setOpen] = useState(false), [slots, setSlots] = useState<string[] | null>(null), [day, setDay] = useState(""), [to, setTo] = useState(""), [st, setSt] = useState<"" | "going" | "done" | "late" | "times" | "when" | "state" | "bad">("");
  const left = x.move.times - (x.moved[code] ?? 0), late = Date.parse(at) < Date.now() + x.move.hours * 3_600_000, load = () => void liveSlots(days).then((s) => setSlots((s ?? []).map((y) => y.at)));
  const list = useMemo(() => [...new Set((slots ?? []).map(dayOf))], [slots]), d = list.includes(day) ? day : (list[0] ?? ""), hours = (slots ?? []).filter((y) => dayOf(y) === d), h = hours.includes(to) ? to : hours[0];
  if (!x.move.on) return null;
  if (st === "done") return <span role="status" className="text-gold">{t("moved")}</span>;
  if (!open) return <button type="button" onClick={() => { setOpen(true); if (!late && left > 0) load(); }} className={LINK}>{t("move")}</button>;
  const go = async () => { if (!h) return; setSt("going"); track("live.move"); const { error } = await call("live_move", { p_code: code, p_at: h }); if (error) { setSt(why(error, ["late", "times", "when", "state"] as const)); if (error.includes("when")) load(); return; } setSt("done"); onDone(); };
  return (
    <div className="hov-rise mt-2 basis-full rounded-[22px] bg-[#170b14] p-5 text-[#F3E9DD] [color-scheme:dark] sm:p-7">
      {late || left < 1 ? <p className="text-[16.5px] leading-relaxed">{t(late ? "tooLate" : "tooMany", { h: x.move.hours, n: x.move.times })}</p> : !slots ? <p role="status" className="animate-pulse text-[16.5px]">{t("wait")}</p> : <>
        <p className="font-display text-[1.45rem] leading-tight">{t("moveT")}</p><p className="mt-1.5 text-[16px] leading-relaxed text-white/75">{t("moveX", { n: left, h: x.move.hours })}</p>
        {list.length ? <div className="mt-4 grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_9rem_auto]"><label className="text-[16.5px]">{t("day")}<select value={d} onChange={(e) => { setDay(e.target.value); setSt(""); }} className={SEL}>{list.map((y) => <option key={y} value={y}>{new Date(`${y}T12:00:00Z`).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</option>)}</select></label><label className="text-[16.5px]">{t("hour")}<select value={h ?? ""} onChange={(e) => { setTo(e.target.value); setSt(""); }} className={SEL}>{hours.map((y) => <option key={y} value={y}>{hourOf(y)}</option>)}</select></label><button type="button" disabled={st === "going"} onClick={() => void go()} className={ROOM_BTN}>{t(st === "going" ? "wait" : "moveGo")}</button></div> : <p className="mt-3 text-[16.5px]">{t("none")}</p>}
        {st && st !== "going" && <p role="alert" className="mt-3 text-[16px] text-[#F3A7A0]">{t(st === "late" ? "tooLate" : st === "times" ? "tooMany" : st, { h: x.move.hours, n: x.move.times })}</p>}</>}
      <button type="button" onClick={() => { setOpen(false); setSt(""); }} className="mt-3 min-h-11 text-[16px] underline underline-offset-4">{t("keep")}</button>
    </div>
  );
}

/** H5: «tell me when a place is free». One request for each person, changed or taken away with a touch. */
export function WaitList({ mine, team, uid, onDone }: { mine: Wait | null; team: StaffCard[]; uid: string; onDone: () => void }) {
  const t = useTranslations("LiveDates"), loc = useLocale(), [open, setOpen] = useState(false), [days, setDays] = useState<number[]>([]), [part, setPart] = useState<Part>("any"), [who, setWho] = useState(""), [st, setSt] = useState<"" | "going" | "bad">("");
  useEffect(() => { setDays(mine?.days ?? []); setPart(mine?.part ?? "any"); setWho(mine?.reader ?? ""); }, [mine]);
  const name = (i: number, w: "long" | "short" = "short") => new Date(Date.UTC(2026, 10, 1 + i)).toLocaleDateString(loc, { weekday: w, timeZone: "UTC" }), db = () => supabaseBrowser().from("live_waits" as never);
  const save = async () => { setSt("going"); track("live.wait"); const { error } = await db().upsert({ user_id: uid, days: [...days].sort(), part, reader: who || null, told_at: null } as never, { onConflict: "user_id" }); setSt(error ? "bad" : ""); if (!error) { setOpen(false); onDone(); } };
  const drop = async () => { setSt("going"); const { error } = await db().delete().eq("user_id", uid); setSt(error ? "bad" : ""); if (!error) onDone(); };
  const chip = (on: boolean) => cn("min-h-12 rounded-full border px-4.5 text-[16px] transition-colors", on ? "border-[#E3C27E] bg-[#E3C27E]/18" : "border-white/30 hover:border-[#C9A46A]");
  return (
    <div className="min-w-0"><h3 className="font-display text-[1.8rem] leading-tight">{t(mine ? "onList" : "listT")}</h3>
      <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{mine ? t("onListX", { d: mine.days.length ? [...mine.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((i) => name(i, "long")).join(", ") : t("anyDay"), p: t(`part.${mine.part}`) }) : t("listX")}</p>
      {open && <div className="hov-rise mt-5 space-y-5">
        <fieldset><legend className="text-[16.5px]">{t("days")}</legend><div className="mt-2.5 flex flex-wrap gap-2">{[1, 2, 3, 4, 5, 6, 0].map((i) => <button key={i} type="button" aria-pressed={days.includes(i)} aria-label={name(i, "long")} onClick={() => setDays(days.includes(i) ? days.filter((y) => y !== i) : [...days, i])} className={chip(days.includes(i))}>{name(i)}</button>)}</div><p className="mt-2 text-[15.5px] text-white/70">{t("daysX")}</p></fieldset>
        <fieldset><legend className="text-[16.5px]">{t("time")}</legend><div className="mt-2.5 flex flex-wrap gap-2">{(["any", "morning", "afternoon", "evening"] as const).map((k) => <button key={k} type="button" aria-pressed={part === k} onClick={() => setPart(k)} className={chip(part === k)}>{t(`part.${k}`)}</button>)}</div></fieldset>
        {team.length > 1 && <label className="block max-w-sm text-[16.5px]">{t("who")}<select value={who} onChange={(e) => setWho(e.target.value)} className={SEL}><option value="">{t("anyone")}</option>{team.map((c) => <option key={c.user_id} value={c.user_id}>{c.name}</option>)}</select></label>}
      </div>}
      <div className="mt-5 flex flex-wrap items-center gap-3">{open ? <><button type="button" disabled={st === "going"} onClick={() => void save()} className={ROOM_BTN}>{t(st === "going" ? "wait" : "listGo")}</button><button type="button" onClick={() => setOpen(false)} className="min-h-12 px-3 text-[16px] underline underline-offset-4">{t("back")}</button></> : <><button type="button" onClick={() => setOpen(true)} className={ROOM_GHOST}>{t(mine ? "change" : "listOpen")}</button>{mine && <button type="button" onClick={() => void drop()} className="min-h-12 px-3 text-[16px] underline underline-offset-4">{t("off")}</button>}</>}</div>
      {st === "bad" && <p role="alert" className="mt-3 text-[16px] text-[#F3A7A0]">{t("bad")}</p>}
    </div>
  );
}

/** H6: some readings paid together and used within some months; each table takes one by itself. */
export function PackCard({ price: p, mine, payment, onDone }: { price: PackPrice; mine: Pack | null; payment: Payment; onDone: () => void }) {
  const t = useTranslations("LiveDates.pack"), tc = useTranslations("Checkout.pay"), fmt = useFormatter(), loc = useLocale(), cur = useMoneyCurrency(), id = useId(), [open, setOpen] = useState(false), [ok, setOk] = useState(false), [st, setSt] = useState<"" | "going" | "consent" | "credits" | "already" | "bad">("");
  const money = (pln: number, eur: number, c: "PLN" | "EUR" = cur) => fmt.number(c === "EUR" ? eur : pln, { style: "currency", currency: c, maximumFractionDigits: 0 }), buy = async (m: "transfer" | "points") => { if (!ok) return setSt("consent"); setSt("going"); track("live.pack"); const { error } = await call("live_pack_buy", { p_method: m, p_currency: cur, p_consent: true }); if (error) return setSt(why(error, ["credits", "already"] as const)); setSt(""); setOpen(false); onDone(); };
  const paid = mine?.status === "paid", left = mine ? mine.n - mine.used : 0, save = p.on ? p.one.pln * p.n - p.pln : 0;
  if (paid) return (
    <div className="min-w-0"><h3 className="font-display text-[1.8rem] leading-tight">{t("have", { n: left })}</h3><div aria-hidden className="mt-4 flex gap-2">{Array.from({ length: mine!.n }, (_, i) => <span key={i} className={cn("h-14 w-9 rounded-[7px] border border-[#C9A46A]/70", i < left ? "bg-[radial-gradient(circle_at_50%_40%,#5a2440,#2a1423)]" : "opacity-35")} />)}</div><p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-white/80">{t("haveX", { d: mine!.expires_at ? new Date(mine!.expires_at).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" }) : "" })}</p></div>
  );
  if (mine) return (
    <div className="min-w-0"><h3 className="font-display text-[1.8rem] leading-tight">{t("waitT")}</h3><p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{t("waitX")}</p><dl className="mt-4 space-y-2.5 text-[16.5px]">{[[tc("amount"), money(mine.price, mine.price, mine.currency)], [tc("reference"), `PACK-${mine.number}`], ...(payment.iban ? [[tc("transfer"), `${payment.iban} · ${payment.holder}`]] : [])].map(([k, v]) => <div key={k}><dt className="text-[15px] text-white/70">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}</dl>{!payment.iban && <p className="mt-3 text-[16px] text-white/75">{tc("soon")}</p>}<button type="button" onClick={async () => { await call("live_pack_do", { p_id: mine.id, p_do: "cancel" }); onDone(); }} className="mt-3 min-h-11 text-[16px] underline underline-offset-4">{t("drop")}</button></div>
  );
  return (
    <div className="min-w-0"><h3 className="font-display text-[1.8rem] leading-tight">{t("title", { n: p.n })}</h3><p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{t("lead", { m: p.months })}</p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1"><span className="font-display text-[2.2rem] leading-none tabular-nums">{money(p.pln, p.eur)}</span>{save > 0 && <span className="text-[16px] text-[#E8C27A]">{t("save", { x: money(save, Math.max(1, p.one.eur * p.n - p.eur)) })}</span>}</p>
      {open && <div className="hov-rise mt-5"><label htmlFor={id} className="flex max-w-xl cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input id={id} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setSt(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{t("consent")}</label></div>}
      <div className="mt-5 flex flex-wrap items-center gap-3">{open ? <><button type="button" disabled={st === "going"} onClick={() => void buy("transfer")} className={ROOM_BTN}>{t("pay")}</button>{p.points > 0 && <button type="button" disabled={st === "going"} onClick={() => void buy("points")} className={ROOM_GHOST}><Icon name="venus" className="h-4 w-4" />{t("points", { n: p.points })}</button>}<button type="button" onClick={() => { setOpen(false); setSt(""); }} className="min-h-12 px-3 text-[16px] underline underline-offset-4">{t("later")}</button></> : <button type="button" onClick={() => setOpen(true)} className={ROOM_GHOST}>{t("open")}</button>}</div>
      {st && st !== "going" && <p role="alert" className="mt-3 text-[16px] text-[#F3A7A0]">{t(`e.${st}`)}</p>}
    </div>
  );
}
