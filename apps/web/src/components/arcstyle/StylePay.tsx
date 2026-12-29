"use client";
/** Buying the Matrix pack or a consultation of style (N103): price, consent, payment (play money for test accounts, Venus Points when the rule allows them). */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { GOLD_BTN } from "@/components/mine/kit";
import { PointsPay } from "@/components/pay/PointsPay";
import { Price } from "@/components/shop/Price";
import { TestPay } from "@/components/sim/TestPay";
import { Link } from "@/i18n/navigation";
import type { StyleKind } from "@/lib/arc-cfg";
import { cn } from "@/lib/cn";
import type { Payment } from "@/lib/settings";
import { orderStyle, styleMine, type StyleOrder } from "@/lib/style-orders";
import { track } from "@/lib/track";
import type { StyleOrders } from "./hooks";

export function StylePay({ o, kind, payment, app, here, line, title, onPaid, button }: { o: StyleOrders; kind: StyleKind; payment: Payment; app?: boolean; here: string; line: string; title: string; onPaid: (x?: StyleOrder) => void; button: string }) {
  const t = useTranslations("StylePay"), tp = useTranslations("Checkout.pay"), locale = useLocale(), fmt = useFormatter(), cur = useMoneyCurrency(), id = useId(), [ok, setOk] = useState(false), [method, setMethod] = useState<"transfer" | "blik">("transfer"), [wait, setWait] = useState(false), [err, setErr] = useState("");
  const p = o.price?.[kind], open = o.list.find((x) => x.kind === kind && x.status === "pending");
  if (o.bad && !p) return <p role="alert" className="text-[17px]">{t("net")} <button type="button" onClick={() => void o.load()} className="underline underline-offset-[6px] hover:text-gold">{t("again")}</button></p>;
  if (!p || !o.ready) return <div aria-hidden className={cn("h-44 animate-pulse rounded-[22px] border", line)} />;
  if (!p.on) return <p className="text-[17px]">{t("off")}</p>;
  if (open) {
    const money = fmt.number(Number(open.price), { style: "currency", currency: open.currency, maximumFractionDigits: 0 }), done = () => { void o.load(); onPaid(open); };
    return (
      <div className={cn("hov-two-in rounded-[22px] border p-6 sm:p-7", line)}>
        <p className="font-display text-[1.7rem] leading-tight">{t("waitT")}</p>
        <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed opacity-80">{t("wait")}</p>
        {open.is_test ? <TestPay key={open.id} kind="style" id={open.id} title={title} onPaid={done} className="mt-5" /> : (
          <dl className="mt-5 grid gap-x-8 gap-y-3 text-[16.5px] sm:grid-cols-2">
            {([[tp("amount"), money], [tp("reference"), `STYLE-${open.number}`], ...(payment.iban ? [[tp("transfer"), `${payment.iban} · ${payment.holder}`]] : []), ...(payment.blik_phone ? [[tp("blik"), payment.blik_phone]] : [])] as [string, string][]).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[15px] opacity-70">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}
            {!payment.iban && !payment.blik_phone && <p className="opacity-80 sm:col-span-2">{tp("soon")}</p>}
          </dl>
        )}
        <PointsPay kind="style" id={open.id} pln={Number(open.pln)} cost={open.points || undefined} uid={o.uid} onPaid={done} className="mt-5" />
        <button type="button" onClick={async () => { await styleMine(open.id, "cancel"); void o.load(); }} className="mt-5 min-h-11 text-[16px] underline underline-offset-[6px] opacity-75 hover:opacity-100">{t("drop")}</button>
      </div>
    );
  }
  const buy = async () => {
    if (!ok) return setErr("consent");
    setWait(true); setErr(""); track(`style.order.${kind}`);
    const r = await orderStyle(kind, { method, currency: cur, lang: locale, consent: true });
    if (r.error) { if (r.error === "already") void o.load(); setErr(r.error === "consent" ? "consent" : r.error === "too_many" ? "many" : "err"); } else { await o.load(); if (r.order?.status === "paid") onPaid(r.order); }
    setWait(false);
  };
  return (
    <div className={cn("rounded-[22px] border p-6 sm:p-7", line)}>
      <p className="font-display text-[2.5rem] leading-none tabular-nums">{p.free ? t("free") : <Price pln={p.pln} eur={p.eur} />}</p>
      {!o.uid ? <p className="mt-5"><Link href={app ? appSignIn(here, "login") : `/login?next=${encodeURIComponent(here)}`} className={GOLD_BTN}>{t("signIn")}</Link></p> : (
        <>
          {!p.free && !!payment.blik_phone && <div role="group" aria-label={t("how")} className="mt-5 flex flex-wrap gap-2.5">{(["transfer", "blik"] as const).map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", method === m ? "border-gold bg-gold/15" : line)}>{tp(m)}</button>)}</div>}
          <label htmlFor={`${id}c`} className="mt-5 flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input id={`${id}c`} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setErr(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{t(kind === "pack" ? "consentPack" : "consentService")}</label>
          <button type="button" disabled={wait} onClick={() => void buy()} className={cn(GOLD_BTN, "mt-5")}>{wait ? t("buying") : button}</button>
          {err && <p role="alert" className="mt-3 text-[16.5px]">{t(`e.${err}` as "e.err")}</p>}
        </>
      )}
    </div>
  );
}
