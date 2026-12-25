"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ForWhomBar, useForWhom } from "@/components/auth/ForWhom";
import { useBirth } from "@/components/auth/useBirth";
import { ROOM_BTN } from "@/components/tarot-room/kit";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import type { Gate } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { type SheetAbout, type SheetRooms, sheetWho, type SheetWho } from "@/lib/sheet";
import { useScrollToResult } from "@/lib/useScrollToResult";
import { SheetBand } from "./SheetBand";

/** Date (and name for the numbers) and, under it, the whole reading. Opens ready for whoever comes from the other room of the same subject. */
export function SheetRoom({ about, couture = false, rooms, other, gates, app }: { about: SheetAbout; couture?: boolean; rooms: SheetRooms; other: boolean; gates?: Record<string, Gate>; app?: boolean }) {
  const t = useTranslations("SheetRoom"), tb = useTranslations("Born"), tc = useTranslations("Calculator.form"), sky = about === "sky", [time, setTime] = useState(""), [city, setCity] = useState<CityOption | null>(null), [noCity, setNoCity] = useState(false), birth = useBirth(), [date, setDate] = useState(""), [name, setName] = useState(""), [who, setWho] = useState<SheetWho | null>(null), [ref, scroll] = useScrollToResult<HTMLDivElement>(), k = `${about}.${couture ? "couture" : "classic"}` as const;
  const fw = useForWhom((p) => { setDate(p.date); setName(p.name); setTime(p.time ?? ""); setCity(p.city ?? null); setWho(null); });
  useEffect(() => { const w = sheetWho(); if (w) { setDate(w.date); setName(w.name); setTime(w.time ?? ""); setCity(w.city ?? null); setWho(w); } }, []);
  useEffect(() => { if (!birth.ready || !birth.date) return; setDate((d) => { if (d && d !== birth.date) return d; setTime((x) => x || birth.time); setCity((x) => x ?? birth.city); return birth.date; }); }, [birth.ready, birth.date, birth.time, birth.city]);
  const line = app ? "border-white/35" : "border-ink/40", field = cn("mt-1 h-14 w-full border-b bg-transparent text-[19px] outline-none focus:border-[#C9A46A]", line, app && "[color-scheme:dark]");
  return (
    <section id="sheet" className="scroll-mt-32">
      <div className="mx-auto max-w-3xl text-center"><h2 className="font-display text-[clamp(2.1rem,5.6vw,3.6rem)] leading-[1.02] text-balance">{t(`${k}.title`)}</h2>{app && <p className="mt-5 text-[18px] leading-relaxed opacity-85">{t(`${k}.text`)}</p>}</div>
      <ForWhomBar fw={fw} className="mx-auto mt-9 max-w-3xl" />
      <form className={cn("mx-auto mt-7 grid max-w-3xl gap-x-8 gap-y-6", about === "number" ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" : sky ? "sm:grid-cols-2" : "max-w-xl")} onSubmit={(e) => { e.preventDefault(); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return; if (sky && time && !city) return setNoCity(true); setWho(sky ? { date, name: name.trim(), time, city } : { date, name: name.trim() }); void fw.after({ date, time: sky ? time : "", city: sky ? city : null, name }, { dateOnly: !sky }); scroll(); }}>
        <label className="block"><span className="block text-[16px] opacity-80">{t("date")}</span><input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} suppressHydrationWarning value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>
        {about === "number" && <label className="block"><span className="block text-[16px] opacity-80">{t("name")}</span><input value={name} maxLength={120} autoComplete="name" onChange={(e) => setName(e.target.value)} className={field} /><span className="mt-2 block text-[15px] leading-snug opacity-70">{t("nameHelp")}</span></label>}
        {sky && <label className="block"><span className="block text-[16px] opacity-80">{tb("time")}</span><input type="time" value={time} onChange={(e) => { setTime(e.target.value); setNoCity(false); }} className={field} /></label>}
        {sky && <div className="sm:col-span-full"><CityField tone={app ? "dark" : "light"} label={<span className={cn("text-[16px] tracking-normal normal-case", app ? "text-white/80" : "text-ink/80")}>{tb("city")}</span>} hint="" placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={city} onChange={(c) => { setCity(c); setNoCity(false); }} invalid={noCity} /><p role={noCity ? "alert" : undefined} className={cn("text-[15px] leading-snug", noCity ? "text-[#B4452F] dark:text-[#F0A79A]" : "opacity-70")}>{noCity ? tb("badCity") : t("hintSky")}</p></div>}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-full"><button type="submit" className={cn(ROOM_BTN, "w-full sm:w-auto sm:min-w-52")}>{t("go")}</button><p className="min-w-0 flex-1 basis-64 text-[15px] leading-snug opacity-70">{t(about === "number" ? "note" : sky ? "noteSky" : "noteDate")}</p></div>
      </form>
      <div ref={ref} className="mt-12 scroll-mt-[var(--hov-header-h)]">{who && <SheetBand about={about} couture={couture} who={who} cfg={rooms[about][couture ? "couture" : "classic"]} other={other} gates={gates} app={app} className={app ? "-mx-2" : "-mx-2 sm:mx-0"} />}</div>
    </section>
  );
}
