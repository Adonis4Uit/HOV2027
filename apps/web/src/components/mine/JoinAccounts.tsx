"use client";
/** N51 · Joining two accounts: she is signed in to the one she KEEPS, the code goes to the e-mail of the other one,
 *  she sees what will move and confirms. The database does the moving (account_join_*); Admin › Users can undo it. */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Counts = Record<string, number>;
type Proof = { counts: Counts; since: string; days: number; fill: string[] };
type Past = { id: string; email: string; at: string; ends: string | null };
type Answer = { error?: string; left?: number; id?: string };
const TOPICS = ["orders", "reports", "readings", "saved", "wishes", "closet", "diary", "salon", "messages", "requests", "codes", "points", "premium"] as const;
const ERR = ["auth", "off", "help", "email", "same", "many", "gone", "late", "tries", "code"] as const;
const KEY = "hov.join";
const call = <T,>(fn: string, args?: object) => supabaseBrowser().rpc(fn as never, args as never) as unknown as Promise<{ data: T | null; error: { message: string } | null }>;
const FIELD = "mt-1.5 h-12 w-full rounded-xl border border-current/25 bg-transparent px-3.5 text-[16px] outline-none focus:border-gold";
const GOLD = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#C9A46A] px-7 text-center text-[16px] leading-tight text-[#17120F] transition-transform active:scale-95 disabled:opacity-45";
const PILL = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-current/25 px-6 text-center text-[15.5px] leading-tight transition-colors hover:border-gold disabled:opacity-45";

export function JoinAccounts({ changed }: { /** Points or Premium may have changed (the wallet of the app reads them again). */ changed?: () => void }) {
  const on = useFeature("accountJoin"), { user } = useAuth(), uid = user?.id, t = useTranslations("JoinAccounts"), f = useFormatter(), locale = useLocale();
  const [step, setStep] = useState<"mail" | "code" | "look" | "done">("mail"), [mail, setMail] = useState(""), [id, setId] = useState(""), [code, setCode] = useState(""), [proof, setProof] = useState<Proof | null>(null);
  const [past, setPast] = useState<Past[]>([]), [yes, setYes] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), head = useRef<HTMLHeadingElement>(null);
  const load = useCallback(async () => { if (!uid) return; const { data } = await call<Past[]>("account_join_mine"); setPast(data ?? []); }, [uid]);
  useEffect(() => { if (on) void load(); }, [on, load]);
  // She goes to read her e-mail and comes back: the place for the code is still open.
  useEffect(() => { try { const x = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { id: string; mail: string; at: number; uid: string } | null; if (x && x.uid === uid && Date.now() - x.at < 20 * 60_000) { setId(x.id); setMail(x.mail); setStep("code"); } } catch { /* no memory, no problem */ } }, [uid]);
  if (!on || !uid) return null;

  const keep = (x: object | null) => { try { if (x) sessionStorage.setItem(KEY, JSON.stringify(x)); else sessionStorage.removeItem(KEY); } catch { /* private window */ } };
  const go = (s: typeof step) => { setStep(s); setMsg(""); window.setTimeout(() => head.current?.focus({ preventScroll: true }), 60); };
  const say = (a: Answer | null) => { const e = ERR.find((x) => x === a?.error); setMsg(e === "code" ? t("e.code", { n: a?.left ?? 0 }) : t(`e.${e ?? "other"}` as "e.other")); };
  const restart = () => { keep(null); setId(""); setCode(""); setProof(null); setYes(false); go("mail"); };
  const run = async <T extends Answer>(fn: string, args: object) => { setBusy(true); setMsg(""); const { data, error } = await call<T>(fn, args); setBusy(false); if (error || !data || data.error) { say(error ? null : data); return data?.error ? { bad: data.error } : null; } return { ok: data }; };

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = mail.trim(), r = await run<Answer>("account_join_ask", { p_email: m, p_locale: locale });
    if (r && "ok" in r && r.ok?.id) { setId(r.ok.id); setCode(""); keep({ id: r.ok.id, mail: m, at: Date.now(), uid }); go("code"); }
  };
  const prove = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run<Answer & Proof>("account_join_prove", { p_id: id, p_code: code });
    if (r && "ok" in r && r.ok) { keep(null); setProof(r.ok); setYes(false); go("look"); }
  };
  const join = async () => {
    const r = await run<Answer>("account_join_do", { p_id: id });
    if (r && "ok" in r) { track("account.join"); go("done"); changed?.(); void load(); }
  };
  const has = proof ? TOPICS.filter((k) => proof.counts[k]) : [], day = (x: string) => f.dateTime(new Date(x), { day: "numeric", month: "long", year: "numeric" });
  const title = "font-display text-[clamp(1.55rem,3.4vw,2.05rem)] leading-tight outline-none";
  const n = step === "mail" ? 1 : step === "code" ? 2 : 3;

  return (
    <div id="join" className="scroll-mt-32">
      <p className="max-w-2xl text-[16.5px] leading-relaxed opacity-80">{t("lead")}</p>
      <div className="mt-6 rounded-[26px] border border-gold/45 p-5 sm:p-7">
        {step !== "done" && <p className="mb-3 text-[15px] opacity-70">{t("step", { n })}</p>}

        {step === "mail" && (
          <form onSubmit={ask}>
            <h3 ref={head} tabIndex={-1} className={title}>{t("mail")}</h3>
            <p className="mt-2 max-w-2xl text-[16px] leading-relaxed opacity-80">{t.rich("mailX", { me: user.email ?? "", b: (c) => <strong className="font-medium [overflow-wrap:anywhere]">{c}</strong> })}</p>
            <label className="mt-5 block max-w-md text-[15px]">{t("other")}<input type="email" required autoComplete="off" inputMode="email" value={mail} onChange={(e) => setMail(e.target.value)} maxLength={200} placeholder="anna@example.com" className={FIELD} /></label>
            {msg && <p role="alert" className="mt-4 text-[15.5px] text-[#b3402e] dark:text-[#f0a08f]">{msg}</p>}
            <button type="submit" disabled={busy || !mail.trim()} className={cn(GOLD, "mt-5 w-full sm:w-auto")}><Icon name="mail" className="h-4 w-4" />{t("send")}</button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={prove}>
            <h3 ref={head} tabIndex={-1} className={title}>{t("code")}</h3>
            <p className="mt-2 max-w-2xl text-[16px] leading-relaxed opacity-80">{t.rich("codeX", { mail, b: (c) => <strong className="font-medium [overflow-wrap:anywhere]">{c}</strong> })}</p>
            <label className="mt-5 block max-w-60 text-[15px]">{t("digits")}<input required autoComplete="one-time-code" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} className={cn(FIELD, "h-14 text-center font-mono text-[26px] tracking-[0.35em]")} /></label>
            {msg && <p role="alert" className="mt-4 text-[15.5px] text-[#b3402e] dark:text-[#f0a08f]">{msg}</p>}
            <div className="mt-5 flex flex-wrap gap-3"><button type="submit" disabled={busy || code.length !== 6} className={cn(GOLD, "w-full sm:w-auto")}>{t("check")}</button><button type="button" disabled={busy} onClick={restart} className={cn(PILL, "w-full sm:w-auto")}>{t("again")}</button></div>
          </form>
        )}

        {step === "look" && proof && (
          <div>
            <h3 ref={head} tabIndex={-1} className={title}>{t(has.length ? "look" : "empty")}</h3>
            <p className="mt-2 max-w-2xl text-[16px] leading-relaxed opacity-80">{t.rich("lookX", { mail, date: day(proof.since), b: (c) => <strong className="font-medium [overflow-wrap:anywhere]">{c}</strong> })}</p>
            {!!has.length && <ul className="mt-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2">{has.map((k) => <li key={k} className="flex items-baseline justify-between gap-4 border-b border-current/12 py-3 text-[16.5px]"><span className="min-w-0">{t(`t.${k}`)}</span><span className="shrink-0 font-display text-[1.5rem] leading-none tabular-nums">{k === "premium" ? t("daysN", { n: proof.counts[k]! }) : proof.counts[k]}</span></li>)}</ul>}
            {!!proof.fill?.length && <p className="mt-5 text-[16px] leading-relaxed">{t("fill", { what: f.list(proof.fill.map((x) => t(`f.${x}` as "f.birth"))) })}</p>}
            <ul className="mt-5 grid gap-2.5 text-[16px] leading-relaxed">{(["not", "closed", "back"] as const).map((k) => <li key={k} className="flex gap-3"><span aria-hidden className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{t(k, { n: proof.days })}</li>)}</ul>
            <label className="mt-6 flex min-h-11 cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input type="checkbox" checked={yes} onChange={(e) => setYes(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{t("yes")}</label>
            {msg && <p role="alert" className="mt-4 text-[15.5px] text-[#b3402e] dark:text-[#f0a08f]">{msg}</p>}
            <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={busy || !yes} onClick={() => void join()} className={cn(GOLD, "w-full sm:w-auto")}>{t(busy ? "busy" : "join")}</button><button type="button" disabled={busy} onClick={restart} className={cn(PILL, "w-full sm:w-auto")}>{t("no")}</button></div>
          </div>
        )}

        {step === "done" && (
          <div role="status">
            <h3 ref={head} tabIndex={-1} className={cn(title, "flex items-start gap-3")}><Icon name="check" className="mt-1.5 h-6 w-6 shrink-0 text-gold" />{t("done")}</h3>
            <p className="mt-2 max-w-2xl text-[16px] leading-relaxed opacity-80">{t("doneX")}</p>
            <button type="button" onClick={() => window.location.reload()} className={cn(GOLD, "mt-5 w-full sm:w-auto")}>{t("see")}</button>
          </div>
        )}
      </div>
      {!!past.length && <div className="mt-7"><h3 className="font-display text-[1.5rem]">{t("past")}</h3><ul className="mt-2 divide-y divide-current/12">{past.map((p) => <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 text-[16px]"><span className="[overflow-wrap:anywhere]">{p.email}</span><span className="opacity-70">{day(p.at)}</span></li>)}</ul></div>}
    </div>
  );
}
