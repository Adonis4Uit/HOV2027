"use client";
/** Buying «My book» (N93): price or offer, consent, payment (with play money for test accounts), and the books already bought. Free mode: nothing of this is drawn. */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useState } from "react";
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { GOLD_BTN } from "@/components/mine/kit";
import { Price } from "@/components/shop/Price";
import { PointsPay } from "@/components/pay/PointsPay";
import { TestPay } from "@/components/sim/TestPay";
import { Link } from "@/i18n/navigation";
import { type BookOrder, type BookPrice, bookPrice, myBooks, orderBook, pickBook } from "@/lib/book";
import { cn } from "@/lib/cn";
import type { Payment } from "@/lib/settings";
import { track } from "@/lib/track";

/** What it costs today and what this person has already bought; read again when she comes back to the page (a transfer may have arrived). */
export function useBooks(uid?: string) {
  const [price, setPrice] = useState<BookPrice | null>(null), [list, setList] = useState<BookOrder[]>([]), [bad, setBad] = useState(false), [ready, setReady] = useState(false);
  const load = useCallback(async () => { const [p, l] = await Promise.all([bookPrice(), uid ? myBooks(uid) : Promise.resolve([])]); setBad(!p); if (p) setPrice(p); setList(l); setReady(true); }, [uid]);
  useEffect(() => { void load(); const again = () => { if (document.visibilityState === "visible") void load(); }; document.addEventListener("visibilitychange", again); return () => document.removeEventListener("visibilitychange", again); }, [load]);
  return { price, list, bad, ready, load };
}
export type Books = ReturnType<typeof useBooks>;

export function BookGate({ books, kind, seal, max, payment, app, uid, here, line, busy, can, onMake }: { books: Books; kind: "me" | "gift"; seal: string; max: number; payment: Payment; app?: boolean; uid?: string; here: string; line: string; busy: boolean; can: boolean; onMake: (o: BookOrder) => void }) {
  const t = useTranslations("MyBook"), b = useTranslations("MyBook.buy"), tp = useTranslations("Checkout.pay"), locale = useLocale(), fmt = useFormatter(), cur = useMoneyCurrency(), id = useId();
  const { price: p, list, bad, load } = books, [ok, setOk] = useState(false), [method, setMethod] = useState<"transfer" | "blik">("transfer"), [wait, setWait] = useState(false), [err, setErr] = useState("");
  const mine = pickBook(list, kind, seal, max), open = mine ? null : (list.find((x) => x.status === "pending" && x.kind === kind) ?? null);
  useEffect(() => { setErr(""); setOk(false); }, [kind]);
  // Just paid: the book is made at once, without another button to look for.
  const [now, setNow] = useState(false), paidNow = () => { setNow(true); void load(); };
  useEffect(() => { if (now && mine && can && !busy) { setNow(false); onMake(mine); } }, [now, mine, can, busy]); // eslint-disable-line react-hooks/exhaustive-deps
  if (bad && !p) return <p role="alert" className="mt-8 text-[17px]">{b("net")} <button type="button" onClick={() => void load()} className="underline underline-offset-[6px] hover:text-gold">{b("again")}</button></p>;
  if (!p || !books.ready) return <div aria-hidden className={cn("mt-8 h-44 animate-pulse rounded-[22px] border", line)} />;
  if (mine) {
    const same = !mine.seal || mine.seal === seal, left = max - mine.changes;
    return (
      <div className="hov-two-in mt-8">
        <p className="text-[17px] leading-relaxed">{b(same ? (mine.made ? "yours" : "paid") : "fix", { n: left })}</p>
        <button type="button" disabled={busy || !can} onClick={() => onMake(mine)} className={cn(GOLD_BTN, "mt-5")}>{t(busy ? "busy" : "make")}</button>
      </div>
    );
  }
  if (open) {
    const money = fmt.number(Number(open.price), { style: "currency", currency: open.currency, maximumFractionDigits: 0 });
    return (
      <div className={cn("hov-two-in mt-8 rounded-[22px] border p-6 sm:p-7", line)}>
        <p className="font-display text-[1.7rem] leading-tight">{b("waitT")}</p>
        <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed opacity-80">{b("wait")}</p>
        {open.is_test ? <TestPay key={open.id} kind="book" id={open.id} title={t("title")} onPaid={paidNow} className="mt-5" /> : (
          <dl className="mt-5 grid gap-x-8 gap-y-3 text-[16.5px] sm:grid-cols-2">
            {([[tp("amount"), money], [tp("reference"), `BOOK-${open.number}`], ...(payment.iban ? [[tp("transfer"), `${payment.iban} · ${payment.holder}`]] : []), ...(payment.blik_phone ? [[tp("blik"), payment.blik_phone]] : [])] as [string, string][]).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[15px] opacity-70">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}
            {!payment.iban && !payment.blik_phone && <p className="sm:col-span-2 opacity-80">{tp("soon")}</p>}
          </dl>
        )}
        <PointsPay kind="book" id={open.id} pln={p.pln} uid={uid} onPaid={paidNow} className="mt-5" />
      </div>
    );
  }
  const buy = async () => {
    if (!ok) return setErr("consent");
    setWait(true); setErr(""); track("book.order");
    const r = await orderBook(kind, cur, locale, method, true);
    if (r.error) { const k = ["consent", "free", "too_many", "blocked", "off"].find((x) => r.error!.includes(x)); if (k === "free") void load(); setErr(k === "consent" ? "consent" : k === "too_many" ? "many" : "err"); } else await load();
    setWait(false);
  };
  return (
    <div className={cn("hov-two-in mt-8 rounded-[22px] border p-6 sm:p-7", line)}>
      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><span className="font-display text-[2.5rem] leading-none tabular-nums"><Price pln={p.pln} eur={p.eur} /></span>{!!p.oldPln && <span className="text-[18px] line-through opacity-60"><span className="sr-only">{b("before")} </span><Price pln={p.oldPln} eur={p.oldEur} /></span>}{p.until && <span className="text-[16px] text-gold">{b("until", { day: fmt.dateTime(new Date(`${p.until}T12:00:00`), { day: "numeric", month: "long" }) })}</span>}</p>
      <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed opacity-80">{b("what", { n: max })}</p>
      {!uid ? <p className="mt-5 text-[17px]"><Link href={app ? appSignIn(here, "login") : `/login?next=${encodeURIComponent(here)}`} className={GOLD_BTN}>{b("signIn")}</Link></p> : (
        <>
          {!!payment.blik_phone && <div role="group" aria-label={b("how")} className="mt-5 flex flex-wrap gap-2.5">{(["transfer", "blik"] as const).map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", method === m ? "border-gold bg-gold/15" : line)}>{tp(m)}</button>)}</div>}
          <label htmlFor={`${id}c`} className="mt-5 flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input id={`${id}c`} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setErr(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{b("consent")}</label>
          <button type="button" disabled={wait} onClick={() => void buy()} className={cn(GOLD_BTN, "mt-5")}>{b(wait ? "buying" : kind === "gift" ? "buyGift" : "buy")}</button>
          {err && <p role="alert" className="mt-3 text-[16.5px]">{b(`e.${err}` as "e.consent")}</p>}
        </>
      )}
    </div>
  );
}

/** Every book of this person, with its state. */
export function BookShelf({ books, line }: { books: Books; line: string }) {
  const t = useTranslations("MyBook"), b = useTranslations("MyBook.buy"), fmt = useFormatter(), l = books.list.filter((x) => x.status !== "cancelled");
  if (!l.length) return null;
  const day = (x: string) => fmt.dateTime(new Date(x), { day: "numeric", month: "long", year: "numeric" });
  return (
    <section>
      <h2 className="font-display text-[clamp(2rem,5vw,3rem)] leading-tight">{b("shelf")}</h2>
      <p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-75">{b("shelfT")}</p>
      <ul className={cn("mt-6 divide-y border-y", line, "divide-[color:inherit]")}>
        {l.map((x) => <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4 text-[17px]"><span>{t(x.kind === "me" ? "forMe" : "forGift")} · {day(x.created_at)}</span><span className="text-[16px] opacity-75">{x.status === "paid" ? (x.made_at ? b("madeOn", { day: day(x.made_at) }) : b("toMake")) : b(x.status === "refunded" ? "refunded" : "toPay")}</span></li>)}
      </ul>
    </section>
  );
}
