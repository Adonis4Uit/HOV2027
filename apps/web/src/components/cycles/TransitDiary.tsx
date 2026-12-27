"use client";
import type { AnyBody } from "@hov/astro/cycles";
import type { Touch } from "@hov/astro/skies";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Kept } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { TEN, useChart } from "./chart";
import { PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, INPUT, lineOf, Night, useBorn } from "./kit";

type Mood = 1 | 2 | 3 | 4 | 5;
type Day = { m: Mood; note?: string; /** The planets that touched the chart: body, point, angle. */ hits: [string, string, number][] };
const FACE = ["#7d5a86", "#8d7aa0", "#b7a48c", "#d9b36a", "#f0c96b"], NEED = 12, iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
/** How much the days change when a planet is there: her mean against all the other days. Only planets met at least three times, and away at least three. */
export function findings(days: Day[]) {
  const mean = (a: Day[]) => a.reduce((s, x) => s + x.m, 0) / a.length;
  return TEN.flatMap((b) => { const w = days.filter((x) => x.hits.some((h) => h[0] === b)), o = days.filter((x) => !x.hits.some((h) => h[0] === b)); return w.length < 3 || o.length < 3 ? [] : [{ body: b, n: w.length, diff: mean(w) - mean(o), weight: (mean(w) - mean(o)) * Math.min(1, Math.sqrt(w.length / 8)) }]; }).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
}
/** B23: how the day went and which planets were on the chart; after some weeks, the ones that really move her (switch «transitDiary»). */
export function TransitDiary({ app }: { app?: boolean }) {
  const t = useTranslations("TransitDiary"), tk = useTranslations("Skies"), tm = useTranslations("Mine"), fmt = useFormatter(), id = useId(), b = useBorn(), c = useChart(b.born), { items, put, drop, where, signed } = useItems<Day>("transit"), line = lineOf(app);
  const [today, setToday] = useState(""), [day, setDay] = useState(""), [m, setM] = useState<Mood | 0>(0), [note, setNote] = useState(""), [msg, setMsg] = useState<"" | "pick" | "saved" | "failed">(""), [hits, setHits] = useState<Touch[] | null>(null), [open, setOpen] = useState(false), [all, setAll] = useState(false);
  useEffect(() => { const d = iso(new Date()); setToday(d); setDay(d); }, []);
  const had = items?.find((x) => x.ref === day);
  useEffect(() => { setM(had?.data.m ?? 0); setNote(had?.data.note ?? ""); setOpen(!!had); }, [had?.ref, day]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!c || !day) return; let off = false;
    void import("@hov/astro/skies").then(({ touches }) => { if (off) return; const { Sun, Moon, Mercury, Venus, Mars } = c.lon; setHits(touches({ Sun, ...(b.born?.time ? { Moon } : {}), Mercury, Venus, Mars, ...(c.asc !== null ? { Asc: c.asc } : {}) }, new Date(`${day}T12:00:00Z`))); });
    return () => { off = true; };
  }, [c, day, b.born]);
  const save = async () => { if (!m) return setMsg("pick"); if (!hits || !day) return; const ok = await put(day, { m, ...(note.trim() ? { note: note.trim().slice(0, 300) } : {}), hits: hits.slice(0, 24).map((h) => [h.body, h.point, h.angle] as [string, string, number]) }, new Date(`${day}T12:00:00Z`).toISOString()); setMsg(ok ? "saved" : "failed"); if (ok) { setOpen(true); track("transit.day"); } };
  const list = items ?? [], left = Math.max(0, NEED - list.length), found = useMemo(() => (left ? [] : findings(list.map((x) => x.data))), [list, left]), top = found[0] && Math.abs(found[0].weight) >= 0.35 ? found[0] : null, big = Math.max(1, ...found.map((x) => Math.abs(x.diff)));
  const say = (h: { body: string; point: string; angle: number }) => t("hit", { planet: tk(`planet.${h.body as AnyBody}`), angle: t(`angle.${h.angle}` as "angle.0"), point: t(`point.${h.point}` as "point.Sun") }), long = (d: string) => fmt.dateTime(new Date(`${d}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="diary" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#2d1f52">
        {c && <form className="mt-4 max-w-3xl" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <fieldset><legend className="font-display text-[clamp(2.2rem,6.6vw,3.6rem)] leading-[1]">{t("howT")}</legend>
            <div className="mt-6 grid grid-cols-5 gap-1.5 sm:gap-3">{([1, 2, 3, 4, 5] as const).map((x) => <label key={x} className={cn("flex min-h-24 cursor-pointer flex-col items-center justify-between gap-2 rounded-2xl border px-0.5 py-3.5 text-center text-[13px] leading-tight transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#F6E3B8] sm:text-[15.5px]", m === x ? "border-[#D9B36A] bg-white/10" : "border-white/20 hover:border-white/45")}>
              <input type="radio" name={`${id}m`} value={x} checked={m === x} onChange={() => { setM(x); setMsg(""); }} className="sr-only" />
              <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true"><circle cx="20" cy="20" r="17" fill={FACE[x - 1]} fillOpacity={m === x ? 1 : 0.55} /><path d={`M10 ${20 + (3 - x) * 1.6}Q20 ${20 + (x - 3) * 6.4} 30 ${20 + (3 - x) * 1.6}`} fill="none" stroke="#1c1016" strokeWidth="2.2" strokeLinecap="round" /></svg>{t(`mood.${x}`)}</label>)}</div></fieldset>
          <div className="mt-6 grid gap-5 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <div><label htmlFor={`${id}n`} className="block text-[15px] text-white/75">{t("note")}</label><input id={`${id}n`} value={note} maxLength={300} placeholder={t("notePh")} onChange={(e) => { setNote(e.target.value); setMsg(""); }} className={INPUT} /></div>
            <div><label htmlFor={`${id}d`} className="block text-[15px] text-white/75">{t("day")}</label><input id={`${id}d`} type="date" value={day} max={today} min="2020-01-01" onChange={(e) => { if (e.target.value && e.target.value <= today) { setDay(e.target.value); setMsg(""); } }} className={INPUT} /></div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="submit" disabled={!items || !hits} className={GOLD_BTN}>{t(had ? "change" : "save")}</button><p aria-live="polite" className={cn("text-[16.5px]", msg === "pick" || msg === "failed" ? "text-[#F0A79A]" : "text-[#E8CB8F]")}>{msg === "failed" ? tm("failed") : msg ? t(msg) : ""}</p></div>
          {items && <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/transits" : "/astrology/diary"} className="mt-5" />}
        </form>}
      </Night>
      {c && day && <section>
        <h2 className={H2}>{t("skyT")}</h2><p className="mt-3 text-[16.5px] opacity-75 first-letter:uppercase">{long(day)}</p>
        {!open ? <div className="mt-5"><p className="max-w-xl text-[17px] leading-relaxed">{t("after")}</p><button type="button" onClick={() => setOpen(true)} className="mt-2 min-h-12 text-[16.5px] text-gold underline underline-offset-[6px]">{t("show")}</button></div> : hits && (hits.length ? <ul className="mt-6 grid gap-x-14 md:grid-cols-2">{hits.slice(0, 10).map((h, i) => <li key={i} className={cn("flex items-center gap-4 border-t py-4 text-[17px]", line)}><PlanetDot body={h.body} className="h-10 w-10 text-[19px]" /><span className="min-w-0">{say(h)}</span></li>)}</ul> : <p className="mt-5 text-[17px]">{t("calm")}</p>)}
      </section>}
      {c && items && <section>
        <h2 className={H2}>{t("findT")}</h2>
        {left > 0 ? <div className="mt-5 max-w-xl"><p className="text-[18px]">{t("wait", { left })}</p><div className="mt-4 flex gap-1" aria-hidden="true">{Array.from({ length: NEED }, (_, i) => <span key={i} className={cn("h-2 flex-1 rounded-full", i < list.length ? "bg-gold" : "bg-current/15")} />)}</div><p className="mt-4 text-[16px] opacity-75">{t("waitX")}</p></div> : <>
          <p className="mt-5 max-w-2xl font-display text-[clamp(1.7rem,4.8vw,2.5rem)] leading-tight">{top ? t("top", { planet: tk(`planet.${top.body}`) }) : t("quiet")}</p>
          {found.length > 0 && <ul className={cn("mt-7 border-b", line)}>{found.map((x) => { const flat = Math.abs(x.weight) < 0.2, w = (Math.abs(x.diff) / big) * 48; return (
            <li key={x.body} className={cn("grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t py-4 md:grid-cols-[2.5rem_9rem_minmax(0,1fr)_17rem]", line)}><PlanetDot body={x.body} className="h-10 w-10 text-[19px]" /><span className="font-display text-xl">{tk(`planet.${x.body}`)}</span>
              <span aria-hidden="true" className="relative col-span-2 h-2.5 rounded-full bg-current/10 md:col-span-1"><i className="absolute inset-y-[-4px] left-1/2 w-px bg-current/40" /><i className={cn("absolute inset-y-0 rounded-full", flat ? "bg-current/35" : x.diff > 0 ? "bg-[#C9A46A]" : "bg-[#8d6aa8]")} style={x.diff > 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }} /></span>
              <span className="col-span-2 text-[15.5px] opacity-80 md:col-span-1">{t(flat ? "flat" : x.diff > 0 ? "up" : "down")}, {t("days", { n: x.n })}</span></li>); })}</ul>}
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("fair")}</p></>}
      </section>}
      {list.length > 0 && <section><h2 className={H2}>{t("listT")}</h2>
        <ul className={cn("mt-6 border-b", line)}>{list.slice(0, all ? undefined : 10).map((x) => <li key={x.ref} className={cn("flex items-center gap-4 border-t py-3.5", line)}><i aria-hidden="true" className="h-9 w-9 shrink-0 rounded-full" style={{ background: FACE[x.data.m - 1] }} /><span className="min-w-0 flex-1"><span className="block text-[16.5px] leading-snug first-letter:uppercase">{long(x.ref)}</span><span className="mt-0.5 block text-[16px] leading-snug opacity-80 first-letter:uppercase">{t(`mood.${x.data.m}`)}{x.data.note && `. ${x.data.note}`}</span></span><button type="button" onClick={() => { setDay(x.ref); scrollTo({ top: 0, behavior: "smooth" }); }} className="min-h-11 text-[15.5px] underline underline-offset-4">{t("edit")}</button><button type="button" onClick={() => void drop(x.ref)} aria-label={`${tm("remove")}: ${long(x.ref)}`} className="grid h-11 w-11 shrink-0 place-items-center opacity-60 hover:opacity-100"><Icon name="trash" className="h-5 w-5" /></button></li>)}</ul>
        {!all && list.length > 10 && <button type="button" onClick={() => setAll(true)} className="mt-4 min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("more", { n: list.length })}</button>}</section>}
    </div>
  );
}
