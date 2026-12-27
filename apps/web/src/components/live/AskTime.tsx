"use client";
/** Asking for a day and an hour at the live table (N93). Since N96 the hours come from the database: those of whoever reads, without what is taken already; always Warsaw time, with the hour of who asks beside it. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { ROOM_BTN } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import { liveAsk, liveSlots } from "@/lib/live";
import type { LiveCfg } from "@/lib/live-cfg";
import type { StaffCard } from "@/lib/staff";
import type { Lang } from "@/lib/tarot";
import { track } from "@/lib/track";

const ZONE = "Europe/Warsaw", dayOf = (at: string) => new Date(at).toLocaleDateString("sv-SE", { timeZone: ZONE }), hourOf = (at: string) => new Date(at).toLocaleTimeString("sv-SE", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" });

export function AskTime({ cfg, q, name, lang, signed, team, reader: first, pair, onDone }: { cfg: LiveCfg; q: string; name: string; lang: Lang; signed: boolean; /** Whoever can be asked for by name. */ team: StaffCard[]; /** Asked for from her page. */ reader?: string; pair?: boolean; onDone: () => void }) {
  const t = useTranslations("LiveTable.ask"), loc = useLocale(), [slots, setSlots] = useState<{ at: string; r: string[] }[] | null>(null), [who, setWho] = useState(first ?? ""), [day, setDay] = useState(""), [at, setAt] = useState(""), [st, setSt] = useState<"" | "going" | "done" | "already" | "when" | "off" | "bad" | "auth_required">("");
  useEffect(() => setWho(first ?? ""), [first]);
  const load = () => void liveSlots(cfg.ask.days, who || undefined).then((x) => setSlots(x ?? []));
  useEffect(load, [cfg.ask.days, who]); // eslint-disable-line react-hooks/exhaustive-deps
  const days = useMemo(() => [...new Set((slots ?? []).map((x) => dayOf(x.at)))], [slots]), d = days.includes(day) ? day : (days[0] ?? ""), hours = useMemo(() => (slots ?? []).filter((x) => dayOf(x.at) === d), [slots, d]), h = hours.find((x) => x.at === at) ?? hours[0];
  if (!slots || !signed || (!days.length && !who)) return null;
  const far = h && new Date(h.at).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }) !== hourOf(h.at), label = (x: string) => new Date(`${x}T12:00:00Z`).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const go = async () => { if (!h) return; setSt("going"); track("live.ask"); const e = await liveAsk({ n: 3, spread: "ppf", q: q.trim(), rev: true, name, ...(who ? { wish: who } : {}), ...(pair ? { pair: true } : {}) }, lang, h.at); setSt((e as "bad" | null) ?? "done"); if (e === "when") load(); if (!e) onDone(); }, sel = "mt-2 min-h-13 w-full rounded-[16px] border border-white/25 bg-[#170b14]/80 px-4 text-[17px] outline-none focus:border-[#C9A46A] [&>option]:bg-[#241020]";
  return (
    <div id="time" className="relative scroll-mt-32 border-t border-white/15 bg-[#170b14]/70 px-6 py-8 sm:px-10 lg:px-14">
      {st === "done" ? <p role="status" className="hov-two-in font-display text-[1.6rem] leading-tight">{t("done")}</p> : <div className="grid items-end gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]">
        <div><h3 className="font-display text-[1.8rem] leading-tight">{t("title")}</h3><p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{t("t")}</p></div>
        <div>
          {team.length > 1 && <label className="mb-4 block text-[16.5px]">{t("who")}<select value={who} onChange={(e) => { setWho(e.target.value); setSt(""); }} className={sel}><option value="">{t("any")}</option>{team.map((c) => <option key={c.user_id} value={c.user_id}>{c.name}</option>)}</select></label>}
          {days.length ? <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]"><label className="text-[16.5px]">{t("day")}<select value={d} onChange={(e) => { setDay(e.target.value); setSt(""); }} className={sel}>{days.map((x) => <option key={x} value={x}>{label(x)}</option>)}</select></label><label className="text-[16.5px]">{t("hour")}<select value={h?.at ?? ""} onChange={(e) => { setAt(e.target.value); setSt(""); }} className={sel}>{hours.map((x) => <option key={x.at} value={x.at}>{hourOf(x.at)}</option>)}</select></label></div> : <p className="text-[16.5px] text-white/85">{t("none")}</p>}
          {far && h && <p className="mt-2 text-[15.5px] text-white/75">{t("yours", { h: new Date(h.at).toLocaleString(loc, { weekday: "long", hour: "2-digit", minute: "2-digit" }) })}</p>}
          {h && <button type="button" disabled={st === "going"} onClick={() => void go()} className={cn(ROOM_BTN, "mt-4")}>{t(st === "going" ? "going" : "go")}</button>}{st && st !== "going" && <p role="alert" className="mt-3 text-[16px] text-[#F3A7A0]">{t(st)}</p>}</div>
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
