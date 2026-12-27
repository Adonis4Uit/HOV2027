"use client";
/** Before the cards (N96): the table is kept, and it opens when the money or the points are there. The page asks again by itself and moves on when it is paid. */
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { PointsPay } from "@/components/pay/PointsPay";
import { TestPay } from "@/components/sim/TestPay";
import { ROOM_BTN, ROOM_GHOST } from "@/components/tarot-room/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { livePay, type LiveView } from "@/lib/live";
import type { Payment } from "@/lib/settings";
import { track } from "@/lib/track";

export function PayTable({ v, payment, leave, again, close }: { v: LiveView; payment: Payment; leave: string; again: () => void; /** Gives the table up. */ close: () => Promise<void> }) {
  const t = useTranslations("Pay"), tl = useTranslations("LiveTable.pay"), tp = useTranslations("Checkout.pay"), fmt = useFormatter(), cur = useMoneyCurrency(), { user } = useAuth(), id = useId(), p = v.pay!;
  const [ok, setOk] = useState(false), [st, setSt] = useState<"" | "wait" | "consent" | "bad">(""), [done, setDone] = useState(!!p.method), [method, setMethod] = useState<"transfer" | "blik">(p.method === "blik" ? "blik" : "transfer"), [sure, setSure] = useState(false);
  useEffect(() => { const k = window.setInterval(again, 6000); return () => window.clearInterval(k); }, [again]);
  const money = fmt.number(cur === "EUR" ? p.eur : p.pln, { style: "currency", currency: cur, maximumFractionDigits: 2, minimumFractionDigits: 0 });
  const go = async () => { if (!ok) return setSt("consent"); setSt("wait"); track("live.pay"); const e = await livePay(v.code, method, cur); if (e) return setSt("bad"); setSt(""); setDone(true); again(); };
  const rows = [[tp("amount"), money], [tp("reference"), `LIVE-${p.n}`], ...(method === "blik" && payment.blik_phone ? [[tp("blik"), payment.blik_phone]] : payment.iban ? [[tp("transfer"), `${payment.iban} · ${payment.holder}`]] : [])] as [string, string][];
  return (
    <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-8 sm:px-8 md:py-12"><div className="mx-auto max-w-4xl">
      <h1 className="font-display text-[clamp(2.1rem,7vw,3.6rem)] leading-[1.02] text-balance">{tl(done ? "waitT" : "t")}</h1>
      <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-white/85">{tl(done ? "wait" : "x")}</p>
      <div className={cn("mt-8 grid gap-5", p.points > 0 && "lg:grid-cols-2")}>
        <div className="rounded-[20px] border border-white/25 bg-[#120911]/60 p-5 sm:p-6">
          <p className="font-display text-[2.4rem] leading-none tabular-nums">{money}</p>
          {p.test && done ? <TestPay kind="live" id={p.id} title={tl("title")} onPaid={again} className="mt-5" /> : done ? (
            <><dl className="mt-5 space-y-3 text-[16.5px]">{rows.map(([k, x]) => <div key={k}><dt className="text-[15px] text-white/70">{k}</dt><dd className="[overflow-wrap:anywhere]">{x}</dd></div>)}</dl>{!payment.iban && !payment.blik_phone && <p className="mt-4 text-[16px] text-white/80">{tp("soon")}</p>}</>
          ) : (
            <>
              {!!payment.blik_phone && <div role="group" aria-label={tp("title")} className="mt-5 flex flex-wrap gap-2.5">{(["transfer", "blik"] as const).map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cn("min-h-12 rounded-full border px-5 text-[16px]", method === m ? "border-[#E3C27E] bg-[#E3C27E]/15" : "border-white/30")}>{tp(m)}</button>)}</div>}
              <label htmlFor={id} className="mt-5 flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input id={id} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setSt(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{t("consentLive")}</label>
              <button type="button" disabled={st === "wait"} onClick={() => void go()} className={cn(ROOM_BTN, "mt-5")}>{t(st === "wait" ? "paying" : "payMoney")}</button>
              {(st === "consent" || st === "bad") && <p role="alert" className="mt-3 text-[16px] text-[#F6DFA6]">{t(`e.${st}`)}</p>}
            </>
          )}
        </div>
        {p.points > 0 && <PointsPay kind="live" id={p.id} cost={p.points} uid={user?.id} dark onPaid={again} className="bg-[#120911]/60" />}
      </div>
      <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-white/75">{tl("back")}</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href={leave} className={ROOM_GHOST}>{tl("later")}</Link><button type="button" onClick={() => { if (!sure) return setSure(true); void close(); }} className="min-h-12 px-3 text-[16px] underline underline-offset-4">{tl(sure ? "sure" : "drop")}</button></div>
    </div></div>
  );
}
