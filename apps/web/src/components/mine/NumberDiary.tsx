"use client";
// Idea 28 of N48 (switch «numberDiary»): every 11:11 noted, with its hour. After a few of them the diary shows which one comes back, when and how often.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { DOUBLES, REVERSED } from "@/components/numerology/AngelHours";
import { cn } from "@/lib/cn";
import { newRef, useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { NumberSays } from "./NumberSays";
import { GOLD_BTN, H2, INPUT, Kept, lineOf, Opening } from "./kit";

export type Seen = { n: string; note?: string };
const QUICK = ["11:11", "22:22", "12:21", "111", "222", "333", "444", "555", "777"], pad = (n: number) => String(n).padStart(2, "0");
/** «1:1» and «11.11» become 01:01 and 11:11; a number stays as it is. Null when it is neither. */
export function clean(raw: string): string | null {
  const v = raw.trim().replace(/[.,;\s]+/, ":"), h = /^(\d{1,2}):(\d{1,2})$/.exec(v);
  if (h) return Number(h[1]) < 24 && Number(h[2]) < 60 ? `${pad(Number(h[1]))}:${pad(Number(h[2]))}` : null;
  return /^\d{1,6}$/.test(v) ? v : null;
}
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function NumberDiary({ app }: { app?: boolean }) {
  const t = useTranslations("NumberDiary"), tm = useTranslations("Mine"), fmt = useFormatter(), locale = useLocale(), { items, put, drop, where, signed } = useItems<Seen>("number"), id = useId(), line = lineOf(app);
  const [v, setV] = useState(""), [note, setNote] = useState(""), [at, setAt] = useState(""), [bad, setBad] = useState<"" | "bad" | "failed">(""), [last, setLast] = useState<{ n: string; at: Date } | null>(null), [all, setAll] = useState(false), [zone, setZone] = useState<string>(), field = useRef<HTMLInputElement>(null);
  useEffect(() => { setZone(Intl.DateTimeFormat().resolvedOptions().timeZone); const h = new Date(), x = `${pad(h.getHours())}:${pad(h.getMinutes())}`; if (DOUBLES.includes(x) || REVERSED.includes(x)) setV(x); }, []);
  const add = async (raw: string) => {
    const n = clean(raw); if (!n) { setBad("bad"); field.current?.focus(); return; }
    const when = at ? new Date(at) : new Date(); setBad("");
    if (await put(newRef(), { n, ...(note.trim() ? { note: note.trim().slice(0, 300) } : {}) }, when.toISOString())) { setLast({ n, at: when }); setV(""); setNote(""); setAt(""); track("number.seen"); } else setBad("failed");
  };
  const list = items ?? [], s = useMemo(() => stats(list.map((x) => ({ n: x.data.n, at: new Date(x.at) }))), [list]), time = (d: Date) => fmt.dateTime(d, { hour: "2-digit", minute: "2-digit", timeZone: zone }), says = last?.n ?? s.top[0]?.[0];
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow="#3a2a10" art={<Clock seen={list.map((x) => new Date(x.at))} strong={list.filter((x) => x.data.n === s.top[0]?.[0]).map((x) => x.at)} label={t("clock")} />}>
        <form className="mt-8 max-w-xl" onSubmit={(e) => { e.preventDefault(); void add(v); }}>
          <label htmlFor={`${id}n`} className="block text-[15px] text-white/75">{t("what")}</label>
          <div className="mt-2 flex gap-3"><input ref={field} id={`${id}n`} value={v} inputMode="text" autoComplete="off" maxLength={7} placeholder={t("ph")} aria-invalid={bad === "bad"} onChange={(e) => { setV(e.target.value); setBad(""); }} className={cn(INPUT, "mt-0 min-w-0 flex-1 font-display text-[1.6rem] tracking-[.06em]")} /><button type="submit" disabled={!items} className={cn(GOLD_BTN, "shrink-0 px-7")}>{t("add")}</button></div>
          <div className="mt-3 flex flex-wrap gap-2">{QUICK.map((n) => <button key={n} type="button" disabled={!items} onClick={() => void add(n)} className="min-h-11 rounded-full border border-white/25 px-4 text-[15.5px] tabular-nums transition-colors hover:border-[#C9A46A] hover:text-[#E8CB8F]">{n}</button>)}</div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><label htmlFor={`${id}x`} className="block text-[15px] text-white/75">{t("note")}</label><input id={`${id}x`} value={note} maxLength={300} placeholder={t("notePh")} onChange={(e) => setNote(e.target.value)} className={cn(INPUT, "h-12")} /></div>
            <div><label htmlFor={`${id}w`} className="block text-[15px] text-white/75">{t("when")}</label><input id={`${id}w`} type="datetime-local" value={at} max={local(new Date())} onChange={(e) => setAt(e.target.value)} className={cn(INPUT, "h-12 min-w-0")} /></div>
          </div>
          <p aria-live="polite" className="mt-4 min-h-7 text-[16.5px] text-[#E8CB8F]">{bad ? <span className="text-[#F0A79A]">{bad === "bad" ? t("bad") : tm("failed")}</span> : last ? t("added", { n: last.n, time: time(last.at) }) : ""}</p>
        </form>
        {items && <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/numbers" : "/numerology/diary"} className="mt-1" />}
      </Opening>

      {items && !list.length && <p className="max-w-xl text-[17px] leading-relaxed"><span className="block font-display text-[1.7rem] leading-tight">{t("empty")}</span><span className="mt-2 block opacity-85">{t("emptyText")}</span></p>}

      {says && <section><h2 className={H2}>{t("says", { n: says })}</h2><NumberSays n={says} className="mt-5 max-w-3xl" /></section>}

      {list.length > 0 && <section className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div><h2 className={H2}>{t("most")}</h2><ol className={cn("mt-6 border-b", line)}>{s.top.slice(0, 5).map(([n, k]) => <li key={n} className={cn("grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-4 border-t py-4", line)}><span className="font-display text-[1.8rem] leading-none tabular-nums">{n}</span><span aria-hidden className="h-1.5 rounded-full bg-[#C9A46A]" style={{ width: `${(k / s.top[0]![1]) * 100}%` }} /><span className="text-[16px] opacity-80">{t("times", { n: k })}</span></li>)}</ol></div>
        <div><h2 className={H2}>{t("clock")}</h2>{list.length < 3 ? <p className="mt-6 text-[17px] leading-relaxed opacity-85">{t("soon")}</p> : <div className="mt-6 space-y-3 font-display text-[1.6rem] leading-snug">{s.part && <p>{t(`part.${s.part}`)}</p>}{s.day !== null && <p>{t("weekday", { day: new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 7 + s.day))) })}</p>}{s.gap && <p>{t("gap", s.gap)}</p>}</div>}<p className="mt-5 text-[15.5px] opacity-70">{t("clockText")}</p></div>
      </section>}

      {list.length > 0 && <section><h2 className={H2}>{t("list")}</h2><ul className={cn("mt-6 border-b", line)}>{list.slice(0, all ? undefined : 12).map((x) => <li key={x.ref} className={cn("flex items-center gap-4 border-t py-3.5", line)}><span className="w-24 shrink-0 font-display text-[1.6rem] leading-none tabular-nums">{x.data.n}</span><span className="min-w-0 flex-1"><span className="block text-[15px] opacity-70">{fmt.dateTime(new Date(x.at), { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: zone })}</span>{x.data.note && <span className="block text-[16.5px] leading-snug">{x.data.note}</span>}</span><button type="button" onClick={() => void drop(x.ref)} aria-label={`${tm("remove")}: ${x.data.n}`} className="grid h-12 w-12 shrink-0 place-items-center opacity-60 hover:opacity-100"><Icon name="trash" className="h-5 w-5" /></button></li>)}</ul>{!all && list.length > 12 && <button type="button" onClick={() => setAll(true)} className="mt-4 min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("more", { n: list.length })}</button>}</section>}
    </div>
  );
}

/** What the meetings have in common. A part of the day or a weekday is named only when it stands out. */
function stats(list: { n: string; at: Date }[]) {
  const count = new Map<string, number>(), parts = { night: 0, morning: 0, day: 0, evening: 0 }, days = Array<number>(7).fill(0);
  for (const x of list) { count.set(x.n, (count.get(x.n) ?? 0) + 1); const h = x.at.getHours(); parts[h < 5 ? "night" : h < 11 ? "morning" : h < 18 ? "day" : "evening"]++; days[x.at.getDay()]!++; }
  const top = [...count].sort((a, b) => b[1] - a[1]), one = (a: number[]) => { const m = Math.max(...a); return m > 1 && a.filter((x) => x === m).length === 1 ? a.indexOf(m) : -1; }, p = one(Object.values(parts)), d = one(days);
  const t0 = top[0], when = t0 && t0[1] > 2 ? list.filter((x) => x.n === t0[0]).map((x) => x.at.getTime()).sort((a, b) => a - b) : null;
  return { top, part: p < 0 ? null : (Object.keys(parts) as (keyof typeof parts)[])[p]!, day: d < 0 ? null : d, gap: when && t0 ? { n: t0[0], days: Math.max(1, Math.round((when.at(-1)! - when[0]!) / 86_400_000 / (when.length - 1))) } : null };
}

/** The day as a circle, midnight at the top: every meeting is a dot at its hour. */
function Clock({ seen, strong, label }: { seen: Date[]; strong: string[]; label: string }) {
  const S = new Set(strong), pt = (h: number, r: number) => { const a = (h / 24) * Math.PI * 2 - Math.PI / 2; return [Math.round(Math.cos(a) * r * 100) / 100, Math.round(Math.sin(a) * r * 100) / 100] as const; };
  return (
    <svg viewBox="-110 -110 220 220" role="img" aria-label={label} className="mx-auto block w-[min(78vw,340px)] lg:w-full lg:max-w-[420px]">
      <circle r="92" fill="none" stroke="#C9A46A" strokeOpacity=".45" strokeWidth=".6" />
      {Array.from({ length: 24 }, (_, h) => { const [a, b] = pt(h, 92), [c, d] = pt(h, h % 6 ? 88 : 83); return <line key={h} x1={a} y1={b} x2={c} y2={d} stroke="#C9A46A" strokeOpacity={h % 6 ? 0.45 : 0.9} strokeWidth=".8" />; })}
      {[0, 6, 12, 18].map((h) => { const [a, b] = pt(h, 102); return <text key={h} x={a} y={b} fill="#F3E9DD" fillOpacity=".75" fontSize="8.5" textAnchor="middle" dominantBaseline="central">{h}</text>; })}
      {seen.slice(0, 300).map((d, i) => { const [x, y] = pt(d.getHours() + d.getMinutes() / 60, 72 - (i % 9) * 5.4), on = S.has(d.toISOString()); return <circle key={i} cx={x} cy={y} r={on ? 3.6 : 2.6} fill={on ? "#E8CB8F" : "#F3E9DD"} fillOpacity={on ? 1 : 0.55} />; })}
      {!seen.length && <text y="2" fill="#E8CB8F" fontSize="30" textAnchor="middle" dominantBaseline="central" className="font-display">11:11</text>}
    </svg>
  );
}
