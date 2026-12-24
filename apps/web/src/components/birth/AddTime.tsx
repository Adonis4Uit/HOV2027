"use client";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { rememberBirth } from "@/components/auth/useBirth";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { saveAstroProfile } from "@/lib/actions/account";
import { cn } from "@/lib/cn";

/** The hour and the city of birth, added where they are missing (My Venus, portrait): kept in the account, or in this browser. `dark` on dark pages. */
export function AddTime({ date, city: was = null, dark, onDone }: { date: string; city?: CityOption | null; dark?: boolean; onDone?: () => void }) {
  const t = useTranslations("AddTime"), tc = useTranslations("Calculator"), router = useRouter(), id = useId(), { user, refresh } = useAuth();
  const [time, setTime] = useState(""), [city, setCity] = useState<CityOption | null>(was), [bad, setBad] = useState(""), [busy, start] = useTransition();
  const save = () => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return setBad("time");
    if (!city) return setBad("city");
    setBad("");
    start(async () => {
      if (user) { const r = await saveAstroProfile({ date, time, cityId: city.id }); if (!r.ok) return setBad("save"); }
      rememberBirth({ date, time, city });
      if (user) { await refresh(); router.refresh(); }
      onDone?.();
    });
  };
  return (
    <form className="mt-6 grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-start" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div><label htmlFor={id} className="block text-[15px] opacity-80">{t("time")}</label><input id={id} type="time" value={time} onChange={(e) => { setTime(e.target.value); setBad(""); }} aria-invalid={bad === "time"} className={cn("mt-3 h-12 w-full border-b bg-transparent text-[18px] focus:border-gold focus:outline-none", dark ? "border-white/40 [color-scheme:dark]" : "border-hairline [[data-theme=dark]_&]:[color-scheme:dark]", bad === "time" && "border-red-500")} /></div>
      <CityField tone={dark ? "dark" : "light"} label={<span className="text-[15px] tracking-normal normal-case">{t("city")}</span>} hint="" placeholder={tc("form.cityPlaceholder")} emptyText={tc("form.cityNone")} value={city} onChange={(c) => { setCity(c); setBad(""); }} invalid={bad === "city"} />
      <button type="submit" disabled={busy} className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#7A1E4E] px-7 text-[16px] text-[#FBEFE6] transition-colors hover:bg-[#8f255c] disabled:opacity-50 sm:mt-8">{busy ? t("saving") : t("save")}<Icon name="arrow" className="h-4 w-4" /></button>
      {bad && <p role="alert" className="text-[15px] text-red-500 sm:col-span-3">{t(`bad.${bad}` as "bad.time")}</p>}
      <p className="text-[14px] opacity-70 sm:col-span-3">{user ? t("keptAccount") : t("keptBrowser")}</p>
    </form>
  );
}
