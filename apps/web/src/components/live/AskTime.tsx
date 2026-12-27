"use client";
/** Asking for a day and an hour at the live table (N93): the days and hours are those of Admin › The live table, always in Warsaw time, with the hour of who asks beside it. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { ROOM_BTN } from "@/components/tarot-room/kit";
import { instantOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { liveAsk } from "@/lib/live";
import type { LiveCfg } from "@/lib/live-cfg";
import type { Lang } from "@/lib/tarot";
import { track } from "@/lib/track";

const ZONE = "Europe/Warsaw", mins = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3)), hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** The hours that can still be asked for on a day of Warsaw. */
export function hoursOf(cfg: LiveCfg, day: string, now = Date.now()) {
  const out: string[] = []; for (let m = mins(cfg.ask.from); m <= mins(cfg.ask.to); m += cfg.ask.step) { const h = hh(m); if (instantOf(day, h, ZONE).getTime() > now + 30 * 60_000) out.push(h); } return out;
}
export function daysOf(cfg: LiveCfg, now = Date.now()) {
  const out: string[] = [], today = new Date(now).toLocaleDateString("sv-SE", { timeZone: ZONE });
  for (let i = 0; i <= cfg.ask.days; i++) { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + i); const s = d.toISOString().slice(0, 10); if (!cfg.ask.closed.includes(d.getUTCDay()) && hoursOf(cfg, s, now).length) out.push(s); }
  return out;
}

export function AskTime({ cfg, q, name, lang, signed, onDone }: { cfg: LiveCfg; q: string; name: string; lang: Lang; signed: boolean; onDone: () => void }) {
  const t = useTranslations("LiveTable.ask"), loc = useLocale(), [now, setNow] = useState(0), [day, setDay] = useState(""), [hour, setHour] = useState(""), [st, setSt] = useState<"" | "going" | "done" | "already" | "when" | "off" | "bad" | "auth_required">("");
  useEffect(() => setNow(Date.now()), []);
  const days = useMemo(() => (now ? daysOf(cfg, now) : []), [cfg, now]), d = day || days[0] || "", hours = useMemo(() => (d ? hoursOf(cfg, d, now) : []), [cfg, d, now]), h = hours.includes(hour) ? hour : (hours[0] ?? "");
  if (!now || !days.length || !signed) return null;
  const at = instantOf(d, h, ZONE), far = new Date(at).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }) !== h, label = (x: string) => new Date(`${x}T12:00:00Z`).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const go = async () => { setSt("going"); track("live.ask"); const e = await liveAsk({ n: 3, spread: "ppf", q: q.trim(), rev: true, name }, lang, at.toISOString()); setSt((e as "bad" | null) ?? "done"); if (!e) onDone(); }, sel = "mt-2 min-h-13 w-full rounded-[16px] border border-white/25 bg-[#170b14]/80 px-4 text-[17px] outline-none focus:border-[#C9A46A] [&>option]:bg-[#241020]";
  return (
    <div className="relative border-t border-white/15 bg-[#170b14]/70 px-6 py-8 sm:px-10 lg:px-14">
      {st === "done" ? <p role="status" className="hov-two-in font-display text-[1.6rem] leading-tight">{t("done")}</p> : <div className="grid items-end gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]">
        <div><h3 className="font-display text-[1.8rem] leading-tight">{t("title")}</h3><p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{t("t")}</p></div>
        <div><div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]"><label className="text-[16.5px]">{t("day")}<select value={d} onChange={(e) => { setDay(e.target.value); setSt(""); }} className={sel}>{days.map((x) => <option key={x} value={x}>{label(x)}</option>)}</select></label><label className="text-[16.5px]">{t("hour")}<select value={h} onChange={(e) => { setHour(e.target.value); setSt(""); }} className={sel}>{hours.map((x) => <option key={x}>{x}</option>)}</select></label></div>
          {far && <p className="mt-2 text-[15.5px] text-white/75">{t("yours", { h: new Date(at).toLocaleString(loc, { weekday: "long", hour: "2-digit", minute: "2-digit" }) })}</p>}
          <button type="button" disabled={st === "going"} onClick={() => void go()} className={cn(ROOM_BTN, "mt-4")}>{t(st === "going" ? "going" : "go")}</button>{st && st !== "going" && <p role="alert" className="mt-3 text-[16px] text-[#F3A7A0]">{t(st)}</p>}</div>
      </div>}
    </div>
  );
}

/** A booked table for the calendar of the phone or of the computer. */
export function IcsButton({ at, code, base, mins: len }: { at: string; code: string; base: string; mins: number }) {
  const t = useTranslations("LiveTable.ask"), loc = useLocale();
  const go = () => {
    const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, ""), a = new Date(at), url = `${location.origin}/${loc}${base}/${code}`;
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//House of Venus//Live table//EN", "BEGIN:VEVENT", `UID:live-${code}@houseofvenus.pl`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(a)}`, `DTEND:${f(new Date(a.getTime() + len * 60_000))}`, `SUMMARY:${t("event").replace(/([,;])/g, "\\$1")}`, `URL:${url}`, `DESCRIPTION:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:House of Venus", "TRIGGER:-PT30M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })); l.download = "house-of-venus.ics"; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000);
  };
  return <button type="button" onClick={go} className="min-h-11 underline underline-offset-4">{t("ics")}</button>;
}
