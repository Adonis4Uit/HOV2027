"use client";
/** B30 · My devices: where the account is open, closing one or all the others (database functions my_sessions, my_session_end). */
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Row = { id: string; started: string; seen: string; agent: string; here: boolean };
const call = <T,>(fn: string, args?: object) => supabaseBrowser().rpc(fn as never, args as never) as unknown as Promise<{ data: T | null; error: { message: string } | null }>;

/** «Chrome», «Android» out of the long line a browser sends. */
export function deviceOf(ua: string): { browser: string; system: string; shape: "phone" | "tablet" | "computer" } | null {
  const app = /HOVApp\//.test(ua) ? "HOV APP" : /HOVDesktop\//.test(ua) ? "House of Venus" : "";
  const browser = app || (/Edg(?:e|A|iOS)?\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser\//.test(ua) ? "Samsung Internet" : /Firefox\/|FxiOS\//.test(ua) ? "Firefox" : /Chrome\/|CriOS\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "");
  const system = /iPad/.test(ua) ? "iPad" : /iPhone|iPod/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "ChromeOS" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "";
  if (!browser || !system) return null;
  return { browser, system, shape: system === "iPad" || (system === "Android" && !/Mobile/.test(ua)) ? "tablet" : system === "iPhone" || system === "Android" ? "phone" : "computer" };
}

/** The outline of the device: a phone, a tablet or a computer. */
function Shape({ kind }: { kind: "phone" | "tablet" | "computer" }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" aria-hidden className="h-11 w-11 shrink-0 text-gold">
      {kind === "phone" ? <><rect x="15" y="6" width="18" height="36" rx="4" /><path d="M22 37.5h4" /></> : kind === "tablet" ? <><rect x="10" y="7" width="28" height="34" rx="3.5" /><path d="M22 37h4" /></> : <><rect x="9" y="10" width="30" height="21" rx="2.5" /><path d="M5 37.5h38" /></>}
    </svg>
  );
}

export function Devices() {
  const t = useTranslations("Devices"), f = useFormatter(), { user, signOut } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null), [err, setErr] = useState(false), [sure, setSure] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(async () => { if (!user) return; const { data, error } = await call<Row[]>("my_sessions"); setErr(!!error); setRows(error ? [] : (data ?? [])); }, [user]);
  useEffect(() => { void load(); }, [load]);
  if (!user) return null;
  if (!rows) return <div className="h-48 animate-pulse rounded-3xl bg-current/5" aria-hidden />;
  const list = [...rows].sort((a, b) => Number(b.here) - Number(a.here)), others = rows.filter((r) => !r.here).length;
  const name = (r: Row) => { const d = deviceOf(r.agent); return d ? (d.browser === "House of Venus" ? t("desktop") : t("on", d)) : t("unknown"); };
  const end = async (id: string | null) => { setBusy(true); setMsg(""); const { data, error } = await call<number>("my_session_end", { p_id: id }); setBusy(false); setSure(""); if (error) return setErr(true); setMsg(t("done", { n: Number(data ?? 0) })); void load(); };
  const everywhere = async () => { setBusy(true); await call("my_session_end", { p_id: null }); await signOut(); };
  const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-current/25 px-5 text-center text-[15px] leading-tight transition-colors hover:border-gold disabled:opacity-45", red = "border-[#b3402e] text-[#b3402e] dark:border-[#f0a08f] dark:text-[#f0a08f]";
  return (
    <div>
      {err && <p role="alert" className="mb-5 text-[16px]">{t("err")}</p>}
      <ul className="divide-y divide-current/12 overflow-hidden rounded-[26px] border border-current/15">
        {list.map((r) => (
          <li key={r.id} className={cn("flex flex-wrap items-center gap-x-5 gap-y-3 p-5", r.here && "bg-gold/[0.07]")}>
            <Shape kind={deviceOf(r.agent)?.shape ?? "computer"} />
            <div className="min-w-0 flex-1 basis-52">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[18px] leading-snug">{name(r)}{r.here && <span className="rounded-full border border-gold/60 px-3 py-0.5 text-[13px]">{t("here")}</span>}</p>
              <p className="mt-1 text-[15px] leading-relaxed opacity-70">{r.here ? t("now") : t("seen", { when: f.relativeTime(new Date(r.seen), new Date()) })} · {t("since", { date: f.dateTime(new Date(r.started), { day: "numeric", month: "long" }) })}</p>
            </div>
            {!r.here && <button type="button" disabled={busy} aria-label={t("outAria", { name: name(r) })} onClick={() => (sure === r.id ? void end(r.id) : setSure(r.id))} onBlur={() => setSure("")} className={cn(pill, "w-full sm:w-auto", sure === r.id && red)}>{sure === r.id ? t("sure") : t("out")}</button>}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        {others > 0 && <button type="button" disabled={busy} onClick={() => (sure === "others" ? void end(null) : setSure("others"))} onBlur={() => setSure("")} className={cn("inline-flex min-h-12 items-center justify-center rounded-full px-7 text-center text-[16px] leading-tight disabled:opacity-45", sure === "others" ? "bg-[#8e2f22] text-white" : "bg-[#C9A46A] text-[#17120F]")}>{sure === "others" ? t("sure") : t("others")}</button>}
        <button type="button" disabled={busy} onClick={() => (sure === "every" ? void everywhere() : setSure("every"))} onBlur={() => setSure("")} className={cn(pill, "min-h-12", sure === "every" && red)}>{sure === "every" ? t("sure") : t("every")}</button>
      </div>
      <p role="status" className="mt-4 min-h-6 text-[16px]">{msg || (!others && !err ? t("only") : "")}</p>
      <p className="mt-1 max-w-2xl text-[15px] leading-relaxed opacity-70">{t("late")}</p>
      <div className="mt-9 border-t border-current/15 pt-7"><h2 className="font-display text-[clamp(1.6rem,3vw,2.1rem)] leading-tight">{t("doubt")}</h2><p className="mt-2 text-[16.5px] leading-relaxed opacity-80">{t("doubtX")} <Link href="/account/settings#password" className="underline decoration-[#C9A46A] underline-offset-[6px]">{t("password")}</Link></p></div>
    </div>
  );
}
