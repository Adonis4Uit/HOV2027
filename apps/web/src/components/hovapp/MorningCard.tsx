"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useLocale } from "next-intl";

type Row = { id: string; at_time: string; days: number[]; is_on: boolean; opts: { show?: boolean } | null };
const tb = () => supabaseBrowser().from("member_reminders" as never), WEEK = [1, 2, 3, 4, 5, 6, 7];

/** Under the card of the day: «every morning on your phone», at the hour she chooses, already turned or as a surprise. It is a reminder like the others (Account › Reminders). */
export function MorningCard({ born }: { /** The date of birth typed in this browser, when the account has none: the morning card is then the same as here. */ born?: string }) {
  const t = useTranslations("Push.morning"), tp = useTranslations("Push"), locale = useLocale(), { user, loading } = useAuth();
  const [row, setRow] = useState<Row | null | undefined>(undefined), [edit, setEdit] = useState(false), [time, setTime] = useState("08:00"), [show, setShow] = useState(true), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [phone, setPhone] = useState(true);
  const load = useCallback(async () => {
    const [{ data }, p] = await Promise.all([tb().select("*").eq("kind", "card").order("is_on", { ascending: false }).order("at_time").limit(1), import("@/lib/push")]);
    const r = ((data as unknown as Row[] | null) ?? [])[0] ?? null;
    setRow(r); setPhone((await p.pushState()) === "on");
    if (r) { setTime(r.at_time.slice(0, 5)); setShow(r.opts?.show === true); }
  }, []);
  useEffect(() => { if (user) void load().catch(() => setRow(null)); }, [user, load]);
  if (loading) return null;
  const line = "flex min-h-12 w-full items-center gap-3 text-left text-[15px] leading-snug";
  const bell = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" className="h-5 w-5 shrink-0 text-[color:var(--app-gold)]" aria-hidden><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>;
  if (!user) return <Link href={"/login?next=/hovapp" as never} className={line}>{bell}<span className="min-w-0 flex-1">{t("guest")}</span><span aria-hidden>→</span></Link>;
  if (row === undefined) return <div className="h-12" />;
  const on = !!row?.is_on;
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    // First the permission of the phone (it must follow the touch), then the hour.
    const p = await import("@/lib/push"), way = p.pushWay(), can = way === "web" || way === "native";
    const err = can ? await p.pushOn(user.id, locale) : null;
    const v = { at_time: time, is_on: true, opts: { show, ...(born ? { born } : {}) }, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Warsaw" };
    const put = (x: Partial<typeof v>) => (row ? tb().update(x as never).eq("id", row.id) : tb().insert({ kind: "card", days: WEEK, ...x } as never));
    let { error } = await put(v);
    // A database without the choice «already turned» yet: the hour is saved all the same.
    if (error && /opts/.test(error.message)) { const { opts: _, ...rest } = v; ({ error } = await put(rest)); }
    setBusy(false);
    if (error) return setMsg(t(error.message.includes("too_many") ? "max" : "err"));
    window.dispatchEvent(new Event("hov:reminders"));
    setMsg(err ? `${t("bellOnly")} ${tp(`err.${err}`)}` : can ? t("done", { time }) : `${t("bellOnly")} ${tp(`way.${way}`)}`);
    setEdit(false); void load();
  };
  const stop = async () => { if (!row) return; setBusy(true); await tb().update({ is_on: false } as never).eq("id", row.id); window.dispatchEvent(new Event("hov:reminders")); setBusy(false); setEdit(false); setMsg(""); void load(); };
  return (
    <div>
      <button type="button" aria-expanded={edit} onClick={() => { setEdit(!edit); setMsg(""); }} className={line}>
        {bell}
        <span className="min-w-0 flex-1">{on ? t(row!.days.length === 7 ? "on" : "onDays", { time: row!.at_time.slice(0, 5) }) : t("offer")}</span>
        <span className="shrink-0 text-[14px] text-[color:var(--app-glow)]">{on ? t("change") : <span aria-hidden className={cn("inline-block transition-transform", edit && "rotate-90")}>→</span>}</span>
      </button>
      {on && !phone && !edit && !msg && <p className="pb-1 pl-8 text-[14px] leading-relaxed text-[color:var(--app-ink)]/70">{t("notHere")}</p>}
      {edit && (
        <form onSubmit={save} className="animate-[hov-app-in_.4s_backwards] pt-2 pb-1">
          <label className="flex items-center justify-between gap-4 text-[15px]">{t("hour")}<input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="h-12 w-40 rounded-xl border border-white/20 bg-black/20 px-3 text-center text-[17px] [color-scheme:dark] outline-none focus:border-[color:var(--app-gold)]" /></label>
          <fieldset className="mt-4 grid gap-2 sm:grid-cols-2">
            <legend className="mb-2 text-[15px]">{t("how")}</legend>
            {([true, false] as const).map((v) => (
              <label key={String(v)} className={cn("flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border p-3 text-[14px] leading-snug", show === v ? "border-[color:var(--app-gold)] bg-white/[0.06]" : "border-white/15")}>
                <input type="radio" name="morning-card" checked={show === v} onChange={() => setShow(v)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#C8A45C]" />
                <span><span className="block text-[15px]">{t(v ? "show" : "hide")}</span><span className="mt-0.5 block text-[color:var(--app-ink)]/65">{t(v ? "showText" : "hideText")}</span></span>
              </label>
            ))}
          </fieldset>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-[color:var(--app-gold)] px-7 text-[15px] text-[#1a0d14] disabled:opacity-60">{t(on ? "save" : "start")}</button>
            {on && <button type="button" disabled={busy} onClick={() => void stop()} className="min-h-12 text-[15px] underline underline-offset-4">{t("stop")}</button>}
            <Link href={"/account/reminders" as never} className="inline-flex min-h-12 items-center text-[15px] text-[color:var(--app-ink)]/75 underline underline-offset-4">{t("all")}</Link>
          </div>
        </form>
      )}
      {msg && <p role="status" className="pb-1 pl-8 text-[14px] leading-relaxed text-[color:var(--app-ink)]/80">{msg}</p>}
    </div>
  );
}
