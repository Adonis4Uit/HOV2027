"use client";
// Account › Reminders (idea 42): what, at what time, on which days. The database clock (cron hov-reminders) puts them in the bell.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

const KINDS = ["card", "outfit", "venus", "diary", "care", "own"] as const, WEEK = [1, 2, 3, 4, 5, 6, 7];
type Row = { id: string; kind: (typeof KINDS)[number]; label: string | null; at_time: string; days: number[]; tz: string; is_on: boolean };
const tb = () => supabaseBrowser().from("member_reminders" as never);

export function Reminders({ off = [] }: { /** Kinds whose feature is switched off. */ off?: string[] }) {
  const t = useTranslations("Remind"), loc = useLocale(), { user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null), [kind, setKind] = useState<Row["kind"]>("card"), [label, setLabel] = useState(""), [time, setTime] = useState("08:00"), [days, setDays] = useState<number[]>(WEEK), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [tz, setTz] = useState("Europe/Warsaw");
  const load = useCallback(async () => { if (!user) return; const { data } = await tb().select("id, kind, label, at_time, days, tz, is_on").order("at_time"); setRows((data as unknown as Row[] | null) ?? []); }, [user]);
  useEffect(() => { void load(); setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Warsaw"); }, [load]);
  const day = (n: number, w: "short" | "long" = "short") => new Date(Date.UTC(2024, 0, n)).toLocaleDateString(loc, { weekday: w, timeZone: "UTC" });
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); if (!days.length) return setMsg(t("pick")); if (kind === "own" && !label.trim()) return; setBusy(true); setMsg("");
    const { error } = await tb().insert({ kind, label: label.trim() || null, at_time: time, days: [...days].sort(), tz } as never);
    setBusy(false); if (error) return setMsg(error.message.includes("too_many") ? t("max") : t("err")); setLabel(""); void load();
  };
  const set = async (id: string, v: Partial<Row>) => { setRows((r) => r && r.map((x) => (x.id === id ? { ...x, ...v } : x))); const { error } = await tb().update(v as never).eq("id", id); if (error) { setMsg(t("err")); void load(); } };
  const input = "mt-1.5 h-12 w-full rounded-xl border border-current/20 bg-transparent px-3 text-[16px] outline-none focus:border-gold [&>option]:text-black";
  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-16">
      <form onSubmit={add} className="space-y-5">
        <h2 className="font-display text-3xl leading-tight">{t("add")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-[15px]">{t("what")}<select value={kind} onChange={(e) => setKind(e.target.value as Row["kind"])} className={input}>{KINDS.filter((k) => !off.includes(k)).map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}</select></label>
          <label className="text-[15px]">{t("time")}<input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={input} /></label>
          <label className="text-[15px] sm:col-span-2">{kind === "own" ? t("wordsReq") : t("words")}<input value={label} required={kind === "own"} maxLength={80} onChange={(e) => setLabel(e.target.value)} className={input} /></label>
        </div>
        <fieldset><legend className="text-[15px]">{t("days")}</legend><div className="mt-2 flex flex-wrap gap-1.5">{WEEK.map((n) => <button key={n} type="button" aria-label={day(n, "long")} aria-pressed={days.includes(n)} onClick={() => setDays(days.includes(n) ? days.filter((x) => x !== n) : [...days, n])} className={cn("min-h-11 min-w-11 rounded-full border px-2.5 text-[14px]", days.includes(n) ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20")}>{day(n)}</button>)}</div></fieldset>
        {msg && <p role="alert" className="text-[15px] text-red-600 dark:text-red-300">{msg}</p>}
        <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-[#7A1E4E] px-8 text-[15px] text-white disabled:opacity-50">{t("save")}</button>
        <p className="text-[14px] leading-relaxed opacity-70">{t("bell")} {t("tz", { tz: tz.replace(/_/g, " ") })}.</p>
      </form>
      <div>
        {rows && !rows.length && <p className="font-display text-2xl leading-snug opacity-80">{t("none")}</p>}
        <ul className="divide-y divide-current/10">{rows?.map((r) => (
          <li key={r.id} className="flex items-center gap-4 py-4">
            <span className={cn("font-display text-3xl tabular-nums", !r.is_on && "opacity-40")}>{r.at_time.slice(0, 5)}</span>
            <span className={cn("min-w-0 flex-1 leading-snug", !r.is_on && "opacity-50")}><span className="block text-[16px]">{r.kind === "own" ? r.label : t(`kinds.${r.kind}`)}</span><span className="block text-[14px] opacity-70">{r.kind !== "own" && r.label ? `${r.label} · ` : ""}{r.days.length === 7 ? t("every") : r.days.map((n) => day(n)).join(", ")}</span></span>
            <button type="button" role="switch" aria-checked={r.is_on} aria-label={r.is_on ? t("on") : t("off")} onClick={() => void set(r.id, { is_on: !r.is_on })} className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", r.is_on ? "bg-[#7A1E4E]" : "bg-current/20")}><span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", r.is_on ? "left-6" : "left-1")} /></button>
            <button type="button" aria-label={`${t("del")} ${r.at_time.slice(0, 5)}`} onClick={async () => { await tb().delete().eq("id", r.id); void load(); }} className="grid h-11 w-9 place-items-center text-xl opacity-60 hover:opacity-100">×</button>
          </li>
        ))}</ul>
      </div>
    </div>
  );
}
