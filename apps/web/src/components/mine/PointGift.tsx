"use client";
/** B34 · Giving Venus Points: she prepares a private link, the friend opens it (page /present/<code>). Rules in Admin › Venus Lab. */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { NumInput } from "@/components/ui/NumInput";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Info = { min: number; max: number; month: number; days: number; free: number; credits: number; used: number };
type Gift = { id: string; amount: number; code: string; status: "open" | "taken" | "back"; note: string | null; created_at: string; expires_at: string; closed_at: string | null };
const call = <T,>(fn: string, args?: object) => supabaseBrowser().rpc(fn as never, args as never) as unknown as Promise<{ data: T | null; error: { message: string } | null }>;
const FIELD = "mt-1.5 h-12 w-full rounded-xl border border-current/25 bg-transparent px-3.5 text-[16px] outline-none focus:border-gold";
const GOLD = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#C9A46A] px-7 text-center text-[16px] leading-tight text-[#17120F] transition-transform active:scale-95 disabled:opacity-45";
const SMALL = "inline-flex min-h-11 flex-auto items-center justify-center whitespace-nowrap rounded-full border border-current/25 px-3 text-[15px] leading-tight transition-colors hover:border-gold disabled:opacity-45 sm:px-5";
const PILL = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-current/25 px-6 text-center text-[15.5px] leading-tight transition-colors hover:border-gold disabled:opacity-45";

export function PointGift({ app, bare, changed }: { app?: boolean; /** Without its own title (inside a panel that has one). */ bare?: boolean; /** The balance has changed (the wallet of the app reads it again). */ changed?: () => void }) {
  const on = useFeature("pointGift"), { user } = useAuth(), uid = user?.id, t = useTranslations("PointGift"), f = useFormatter(), locale = useLocale();
  const [info, setInfo] = useState<Info | null>(null), [gifts, setGifts] = useState<Gift[]>([]), [n, setN] = useState(10), [note, setNote] = useState(""), [made, setMade] = useState<{ code: string; n: number } | null>(null);
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [copied, setCopied] = useState("");
  const load = useCallback(async () => {
    if (!uid) return;
    const [a, b] = await Promise.all([call<Info>("point_gift_info"), supabaseBrowser().from("point_gifts" as never).select("id, amount, code, status, note, created_at, expires_at, closed_at").eq("from_user" as never, uid as never).order("created_at" as never, { ascending: false }).limit(12)]);
    if (!a.error && a.data) { setInfo(a.data); setN((x) => Math.max(a.data!.min, Math.min(x, a.data!.free || x))); }
    setGifts((b.data as unknown as Gift[] | null) ?? []);
  }, [uid]);
  useEffect(() => { if (on) void load(); }, [on, load]);
  if (!on || !uid || !info) return null;
  const day = (x: string) => f.dateTime(new Date(x), { day: "numeric", month: "long" });
  const link = (code: string) => `${window.location.origin}/${locale}/present/${code}`;
  const copy = async (code: string) => { try { await navigator.clipboard.writeText(link(code)); setCopied(code); window.setTimeout(() => setCopied(""), 2400); } catch { /* the link stays readable */ } };
  const send = async (code: string, amount: number) => { const x = { title: "House of Venus", text: t("msg", { n: amount }), url: link(code) }; if (navigator.share) { try { await navigator.share(x); return; } catch (e) { if ((e as Error).name === "AbortError") return; } } void copy(code); };
  const make = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    const { data, error } = await call<{ code: string; credits: number }>("point_gift_make", { p_n: n, p_note: note });
    setBusy(false);
    if (error || !data) { const k = /\b(low|range|month|join)\b/.exec(error?.message ?? "")?.[1] ?? "other"; return setMsg(k === "range" ? t("e.range", { min: info.min, max: info.max }) : k === "month" ? t("e.month", { n: info.month }) : t(`e.${k}` as "e.low")); }
    track("points.gift"); setMade({ code: data.code, n }); setNote(""); changed?.(); void load();
  };
  const cancel = async (id: string) => { setBusy(true); await call("point_gift_cancel", { p_id: id }); setBusy(false); setMade(null); changed?.(); void load(); };
  const cap = Math.min(info.max, info.free, Math.max(0, info.month - info.used));
  return (
    <section id="gift" className="scroll-mt-32">
      {!bare && <h3 className={cn("font-display leading-tight", app ? "text-3xl" : "text-[clamp(1.7rem,3.2vw,2.4rem)]")}>{t("title")}</h3>}
      <p className={cn("max-w-2xl text-[16.5px] leading-relaxed opacity-80", !bare && "mt-2")}>{t("lead")}</p>
      <div className="mt-5 grid gap-6 rounded-[26px] border border-gold/45 p-5 sm:p-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        <div><p className="font-display text-[clamp(1.7rem,4.4vw,2.3rem)] leading-[1.08]">{info.free > 0 ? t("free", { n: info.free }) : t("none")}</p><p className="mt-3 text-[15.5px] leading-relaxed opacity-75">{t("freeX")}</p>{info.free < info.min && <Link href="/hovapp/me" className="mt-4 inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("get")}</Link>}</div>
        {made ? (
          <div role="status">
            <p className="flex items-start gap-3 font-display text-[1.7rem] leading-tight"><Icon name="gift" className="mt-1 h-6 w-6 shrink-0 text-gold" />{t("ready", { n: made.n })}</p>
            <p className="mt-4 rounded-xl border border-dashed border-gold/70 px-4 py-3 font-mono text-[14.5px] leading-snug break-all select-all">{link(made.code).replace(/^https?:\/\//, "")}</p>
            <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => void send(made.code, made.n)} className={GOLD}>{t("send")}</button><button type="button" onClick={() => void copy(made.code)} className={PILL}>{copied === made.code && <Icon name="check" className="h-4 w-4 text-gold" />}<span aria-live="polite">{t(copied === made.code ? "copied" : "copy")}</span></button></div>
            <button type="button" onClick={() => setMade(null)} className="mt-3 min-h-11 text-[15.5px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("another")}</button>
          </div>
        ) : cap >= info.min ? (
          <form onSubmit={make} className="grid gap-4">
            <label className="block text-[15px]">{t("n")}<NumInput type="number" min={info.min} max={cap} value={n} onChange={(e) => setN(Math.min(info.max, Math.max(0, Math.round(Number(e.target.value) || 0))))} className={cn(FIELD, "block max-w-40")} /></label>
            <label className="text-[15px]">{t("note")}<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={t("notePh")} className={FIELD} /></label>
            {msg && <p role="alert" className="text-[15.5px] text-[#b3402e] dark:text-[#f0a08f]">{msg}</p>}
            <div><button type="submit" disabled={busy || n < info.min || n > info.free} className={cn(GOLD, "w-full sm:w-auto")}><Icon name="gift" className="h-4 w-4" />{t("make")}</button></div>
          </form>
        ) : info.free >= info.min ? <p className="self-center text-[16px] leading-relaxed">{t("e.month", { n: info.month })}</p> : null}
      </div>
      {!!gifts.length && (
        <div className="mt-7">
          <h4 className="font-display text-[1.5rem]">{t("list")}</h4>
          <ul className="mt-3 divide-y divide-current/12 rounded-[22px] border border-current/15">
            {gifts.map((g) => { const open = g.status === "open" && Date.parse(g.expires_at) > Date.now(); return (
              <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                <span className="w-14 shrink-0 font-display text-[1.9rem] leading-none">{g.amount}</span>
                <span className="min-w-0 flex-1 basis-44 text-[15.5px] leading-snug">{open ? t("st.open", { date: day(g.expires_at) }) : g.status === "taken" ? t("st.taken", { date: day(g.closed_at ?? g.created_at) }) : t("st.back")}{g.note && <span className="block break-words opacity-70">{g.note}</span>}</span>
                {open && <span className="flex w-full flex-wrap gap-2 sm:w-auto"><button type="button" onClick={() => void send(g.code, g.amount)} className={SMALL}>{copied === g.code ? t("copied") : t("send")}</button><button type="button" disabled={busy} onClick={() => void cancel(g.id)} className={SMALL}>{t("take")}</button></span>}
              </li>); })}
          </ul>
        </div>
      )}
    </section>
  );
}
