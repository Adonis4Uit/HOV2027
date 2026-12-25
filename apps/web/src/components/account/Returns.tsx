"use client";
/** B44 · The returns of a member, step by step, with the legal dates (functions my_withdrawals, my_withdrawal_sent). */
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { addDays, returnStep, STEPS, type ReturnRow } from "@/lib/returns";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Link } from "@/i18n/navigation";

export function Returns({ address, form, app }: { /** Inside the HOV APP: the row above already has the title. */ app?: boolean; /** Where the parcels go (Admin › Settings › Contacts). */ address: string; /** The withdrawal form is on. */ form: boolean }) {
  const t = useTranslations("PieceReturns"), f = useFormatter(), { user } = useAuth(), [rows, setRows] = useState<ReturnRow[]>([]), [nr, setNr] = useState<Record<string, string>>({}), [msg, setMsg] = useState("");
  const load = useCallback(async () => { if (!user) return; const { data } = await (supabaseBrowser().rpc("my_withdrawals" as never) as unknown as Promise<{ data: ReturnRow[] | null }>); setRows(data ?? []); }, [user]);
  useEffect(() => { void load(); }, [load]);
  const day = (x: string | Date) => f.dateTime(typeof x === "string" && x.length === 10 ? new Date(`${x}T12:00:00Z`) : new Date(x), { day: "numeric", month: "long" });
  const sent = async (id: string) => { setMsg(""); const { data, error } = await supabaseBrowser().rpc("my_withdrawal_sent" as never, { p_id: id, p_tracking: nr[id] ?? "" } as never); if (error || data !== true) return setMsg(t("err")); void load(); };
  if (!rows.length && !form) return null;
  return (
    <section id="returns" className={cn(!app && "scroll-mt-32 border-t border-hairline pt-9")}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><div className="min-w-0">{!app && <h2 className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-tight">{t("title")}</h2>}<p className="mt-2 max-w-2xl text-[16.5px] leading-relaxed text-muted">{t("lead")}</p></div>
        {form && <Link href="/withdrawal" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-gold/60 px-6 text-[16px] transition-colors hover:bg-gold/10">{t("start")}</Link>}</div>
      {msg && <p role="alert" className="mt-4 text-[15.5px] text-[#b3402e] dark:text-[#f0a08f]">{msg}</p>}
      <ul className="mt-6 space-y-5">
        {rows.map((w) => {
          const at = returnStep(w), no = w.status === "rejected", dates: (string | null)[] = [w.created_at, null, w.sent_on, w.arrived_on, w.checked_on, w.refunded_on], parcel = w.kind === "shop" || w.kind === "other";
          const steps = STEPS.map((s, i) => ({ s, i })).filter((x) => parcel || !["sent", "arrived", "checked"].includes(x.s));
          return (
            <li key={w.id} className="rounded-[24px] border border-hairline p-5 sm:p-7">
              <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><span className="font-display text-[1.5rem] leading-tight break-words">{w.items || t("of", { ref: w.order_ref || "—" })}</span><span className="text-[15px] text-muted">{w.items && w.order_ref ? `${t("of", { ref: w.order_ref })} · ` : ""}{t("asked", { date: day(w.created_at) })}</span></p>
              {no ? <p className="mt-4 text-[17px]">{t("rejected")}</p> : (
                <ol className="mt-6 grid gap-y-0 sm:flex sm:gap-0">
                  {steps.map(({ s, i }, j) => { const done = i <= at, last = j === steps.length - 1; return (
                    <li key={s} aria-current={i === at ? "step" : undefined} className="relative flex min-h-13 gap-4 pb-3 sm:min-h-0 sm:flex-1 sm:flex-col sm:gap-3 sm:pb-0">
                      {!last && <span aria-hidden className={cn("absolute top-7 bottom-0 left-[13px] w-px sm:top-[13px] sm:right-0 sm:bottom-auto sm:left-7 sm:h-px sm:w-auto", i < at ? "bg-gold" : "bg-hairline")} />}
                      <span className={cn("relative z-[1] flex h-7 w-7 shrink-0 items-center justify-center rounded-full border", done ? "border-gold bg-gold text-white" : "border-hairline bg-bg")}>{done && <Icon name="check" className="h-3.5 w-3.5" />}</span>
                      <span className={cn("pr-3 text-[15.5px] leading-snug", !done && "text-muted")}>{t(`s.${s}`)}{dates[i] && done && <span className="block text-[14px] text-muted">{day(dates[i]!)}</span>}</span>
                    </li>); })}
                </ol>)}
              {w.reply && <p className="mt-5 border-l-2 border-gold pl-4 text-[16px] leading-relaxed whitespace-pre-line"><span className="block text-[14px] text-muted">{t("reply")}</span>{w.reply}</p>}
              {!no && w.status !== "done" && (
                <div className="mt-5 grid gap-5 rounded-2xl bg-gold/[0.07] p-5 md:grid-cols-2">
                  {parcel && !w.arrived_on ? (
                    <div className="text-[16px] leading-relaxed">
                      {!w.sent_on && <p className="font-medium">{t("sendBy", { date: day(addDays(w.created_at, 14)) })}</p>}
                      {w.sent_on && <p>{t("sentOn", { date: day(w.sent_on) })}{w.tracking && <span className="font-mono text-[15px]"> · {w.tracking}</span>}</p>}
                      {address && <p className="mt-2 whitespace-pre-line"><span className="block text-[14.5px] text-muted">{t("to")}</span>{address}</p>}
                      {!w.sent_on && <form onSubmit={(e) => { e.preventDefault(); void sent(w.id); }} className="mt-4 flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1 basis-44 text-[14.5px]">{t("track")}<input value={nr[w.id] ?? ""} onChange={(e) => setNr({ ...nr, [w.id]: e.target.value })} maxLength={120} className="mt-1 h-12 w-full rounded-xl border border-hairline bg-bg px-3.5 text-[16px] outline-none focus:border-gold" /></label><button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-[#C9A46A] px-6 text-[16px] text-[#17120F]">{t("sentBtn")}</button></form>}
                    </div>) : <span className="hidden" />}
                  <div className="text-[16px] leading-relaxed"><p className="font-medium">{t("refundBy", { date: day(addDays(w.created_at, 14)) })}</p><p className="mt-1.5 text-[15px] text-muted">{t("refundWait")}</p></div>
                </div>)}
              {w.status === "done" && w.refund != null && <p className="mt-5 font-display text-[1.6rem]">{t("amount", { n: f.number(Number(w.refund), { style: "currency", currency: w.refund_currency || "PLN", currencyDisplay: "narrowSymbol" }) })}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
