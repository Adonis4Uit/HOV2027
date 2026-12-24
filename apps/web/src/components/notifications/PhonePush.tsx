"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { deviceName, pushOff, pushOn, pushState, pushTest, pushWay, readKept, thisEndpoint, writeKept, type Device, type PushWay } from "@/lib/push";
import { supabaseBrowser } from "@/lib/supabase/client";

const tb = () => supabaseBrowser().from("push_devices" as never);

/** «On your phone, also with the site closed»: this device on or off, what reaches it, a test and the list of her devices. */
export function PhonePush() {
  const t = useTranslations("Push"), fmt = useFormatter(), locale = useLocale(), { user } = useAuth();
  const [way, setWay] = useState<PushWay | null>(null), [state, setState] = useState<"on" | "off" | "denied">("off"), [list, setList] = useState<Device[]>([]), [me, setMe] = useState<string | null>(null);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null);
  const load = useCallback(async () => {
    setWay(pushWay()); setState(await pushState()); setMe(await thisEndpoint());
    const { data } = await tb().select("id, endpoint, name, everything, last_ok, created_at").order("created_at");
    setList((data as unknown as Device[] | null) ?? []);
  }, []);
  useEffect(() => { void load(); const f = () => void load(); window.addEventListener("hov:push", f); return () => window.removeEventListener("hov:push", f); }, [load]);
  if (!way || !user) return null;
  const here = list.find((d) => d.endpoint === me), can = way === "web" || way === "native";
  const press = async () => {
    setBusy(true); setMsg(null);
    if (state === "on") await pushOff();
    else { const e = await pushOn(user.id, locale); if (e) setMsg({ bad: true, text: t(`err.${e}`) }); }
    await load(); setBusy(false);
  };
  const everything = async (v: boolean) => {
    if (!here) return;
    setList((l) => l.map((d) => (d.id === here.id ? { ...d, everything: v } : d)));
    const { error } = await tb().update({ everything: v } as never).eq("id", here.id);
    if (error) { setMsg({ bad: true, text: t("err.net") }); return void load(); }
    const k = readKept(); if (k) writeKept({ ...k, all: v });
  };
  const test = async () => { setBusy(true); const r = await pushTest(false); setMsg({ bad: r === "err", text: t(`test.${r}`) }); setBusy(false); };
  const remove = async (d: Device) => { if (d.endpoint === me) return void press(); await tb().delete().eq("id", d.id); void load(); };
  return (
    <section aria-labelledby="phone-push" className="mb-10 rounded-[1.6rem] border border-current/15 p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" className="mt-1 h-7 w-7 shrink-0 text-gold" aria-hidden><rect x="6.5" y="2.5" width="11" height="19" rx="2.6" /><path d="M10.5 18.7h3M2.6 8.6a6 6 0 0 0 0 6.8M21.4 8.6a6 6 0 0 1 0 6.8" /></svg>
        <div className="min-w-0 flex-1">
          <h2 id="phone-push" className="font-display text-2xl leading-tight">{t("title")}</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed opacity-75">{t(state === "on" ? (way === "native" ? "onNative" : "on") : "lead")}</p>
        </div>
        {can && state !== "denied" && (
          <button type="button" role="switch" aria-checked={state === "on"} aria-labelledby="phone-push" disabled={busy} onClick={() => void press()} className={cn("relative mt-1 h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60", state === "on" ? "bg-[#7A1E4E]" : "bg-current/20")}><span className={cn("absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all", state === "on" ? "left-7" : "left-1")} /></button>
        )}
      </div>
      {state === "denied" && <p className="mt-4 text-[15px] leading-relaxed">{t(way === "native" ? "deniedNative" : "denied")}</p>}
      {!can && <p className="mt-4 text-[15px] leading-relaxed">{t(`way.${way}`)}</p>}
      {state === "on" && way === "web" && (
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-current/10 pt-5">
          <label className="flex min-h-11 flex-1 basis-64 cursor-pointer items-center gap-3 text-[15px] leading-snug"><input type="checkbox" checked={!!here?.everything} onChange={(e) => void everything(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#7A1E4E]" />{t("everything")}</label>
          <button type="button" disabled={busy} onClick={() => void test()} className="min-h-11 rounded-full border border-current/25 px-6 text-[15px] disabled:opacity-50">{t("test.go")}</button>
        </div>
      )}
      {msg && <p role="status" className={cn("mt-4 text-[15px] leading-relaxed", msg.bad && "text-red-600 dark:text-red-300")}>{msg.text}</p>}
      {list.length > (here ? 1 : 0) && (
        <div className="mt-5 border-t border-current/10 pt-4">
          <h3 className="text-[14px] opacity-70">{t("devices")}</h3>
          <ul className="mt-1 divide-y divide-current/10">{list.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2.5 text-[15px]">
              <span className="min-w-0 flex-1 leading-snug"><span className="block truncate">{d.name || deviceName()}{d.id === here?.id && <span className="opacity-60"> · {t("this")}</span>}</span><span className="block text-[13px] opacity-60">{t("since", { date: fmt.dateTime(new Date(d.created_at), { day: "numeric", month: "long", year: "numeric" }) })}</span></span>
              <button type="button" aria-label={`${t("remove")} ${d.name}`} onClick={() => void remove(d)} className="grid h-11 w-9 place-items-center text-xl opacity-60 hover:opacity-100">×</button>
            </li>
          ))}</ul>
        </div>
      )}
    </section>
  );
}
