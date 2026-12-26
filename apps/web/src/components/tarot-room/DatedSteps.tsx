"use client";
// F23 «Three practical steps»: each has a day (to change), a reminder for those who want it, or a line in their own calendar.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { orderSteps, saysToday, stepDates, stepsIcs, stepTime, dayKey, type StepWhen } from "@/lib/step-dates";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { ROOM_GHOST } from "./kit";

export function DatedSteps({ steps: given, title, app }: { steps: string[]; title: string; app?: boolean }) {
  const t = useTranslations("TarotRoom.dates"), lang = useLocale(), { user } = useAuth(), steps = useMemo(() => orderSteps(given), [given]), [when, setWhen] = useState<StepWhen[] | null>(null), [set, setSet] = useState<Record<number, string>>({}), [msg, setMsg] = useState("");
  useEffect(() => { let on = true; const now = new Date(), first = (w: StepWhen[]) => (steps[0] && saysToday(steps[0]) ? [{ on: dayKey(now), why: "today" as const }, ...w.slice(1)] : w); setWhen(first(stepDates(now, null))); void import("@/lib/sky").then(({ nextPhase }) => { if (on) setWhen((w) => (w && w[2]!.why === "week" ? first(stepDates(now, { new: nextPhase(0, now), full: nextPhase(180, now) })) : w)); }).catch(() => {}); return () => { on = false; }; }, [steps]);
  const nice = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long" });
  const remind = async (i: number) => {
    if (!user || !when) return; setSet((s) => ({ ...s, [i]: "busy" })); setMsg("");
    const x = steps[i]!, at = stepTime(when[i]!.on, new Date()), label = x.length > 80 ? `${x.slice(0, 78).replace(/\s\S*$/, "")}…` : x;
    const { error } = await supabaseBrowser().from("member_reminders" as never).insert({ kind: "own", label, at_time: at, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Warsaw", opts: { on: when[i]!.on, href: "/account/tarot" } } as never);
    if (error) { setSet((s) => { const o = { ...s }; delete o[i]; return o; }); setMsg(t(error.message.includes("too_many") ? "max" : "bad")); return; }
    setSet((s) => ({ ...s, [i]: at })); track("steps.remind"); window.dispatchEvent(new Event("hov:reminders"));
  };
  const file = async () => { if (!when) return; const { saveBlob } = await import("@/lib/pdf/download"); saveBlob(new Blob([stepsIcs(steps.map((text, i) => ({ text, on: when[i]!.on })), title, `${window.location.origin}/${lang}/account/tarot`)], { type: "text/calendar" }), "house-of-venus.ics"); track("steps.ics"); };
  return (
    <>
      <ol className="mt-7 divide-y divide-white/15 border-y border-white/15">{steps.map((s, i) => { const w = when?.[i]; return (
        <li key={s} className="grid gap-x-10 gap-y-4 py-6 md:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0"><p className="min-h-[1.5em] text-[16px] text-[#E3C98F] first-letter:uppercase">{w ? `${nice(w.on)}${w.why === "new" || w.why === "full" ? `, ${t(w.why)}` : ""}` : ""}</p><p className="mt-1.5 text-[18px] leading-[1.6] text-[#F3E9DD]">{s}</p></div>
          <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-stretch">
            <input type="date" aria-label={t("day")} value={w?.on ?? ""} min={dayKey(new Date())} disabled={!!set[i]} onChange={(e) => { const v = e.target.value; if (v) setWhen((o) => o && o.map((x, k) => (k === i ? { on: v, why: "tomorrow" } : x))); }} className="h-12 min-w-0 flex-1 rounded-full border border-white/25 bg-black/25 px-5 text-[16px] outline-none focus:border-[#C9A46A] disabled:opacity-50 md:flex-none" />
            {user && <button type="button" disabled={!!set[i]} onClick={() => void remind(i)} className={cn(ROOM_GHOST, set[i] && set[i] !== "busy" && "border-[#C9A46A] text-[#F0D9A4] !opacity-100")}>{set[i] && set[i] !== "busy" ? t("set", { at: set[i] }) : t("remind")}</button>}
          </div>
        </li>); })}</ol>
      {msg && <p role="alert" className="mt-4 text-[16px] text-[#F3B8A8]">{msg}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-2"><button type="button" onClick={() => void file()} className="min-h-12 text-[16.5px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("ics")}</button><p className="max-w-md text-[15.5px] leading-relaxed text-white/65">{t(user ? (app ? "hintApp" : "hint") : "guest")}</p></div>
    </>
  );
}
