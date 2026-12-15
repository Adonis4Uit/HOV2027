"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { fieldClass, labelClass } from "@/components/auth/AuthShell";
import { formatMoney, useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { placeOrder } from "@/lib/actions/shop";
import { cn } from "@/lib/cn";
import type { Payment, Shipping } from "@/lib/settings";

type Method = "pl" | "eu" | "pickup";

export function CheckoutForm({ shipping, payment, initial }: { shipping: Shipping; payment: Payment; initial: Record<string, string> }) {
  const t = useTranslations("Checkout");
  const locale = useLocale();
  const { items, currency, clear, remove } = useBag();
  const [method, setMethod] = useState<Method>(initial.country && !/pol|pl/i.test(initial.country) ? "eu" : "pl");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ number: number; total: number } | null>(null);

  const subtotal = items.reduce((s, i) => s + (currency === "EUR" ? i.priceEur : i.price), 0);
  const rate = (pln: number) => (currency === "EUR" ? Math.round(pln / 4.3) : pln);
  const ship = method === "pickup" || subtotal >= rate(shipping.free_over) ? 0 : rate(method === "eu" ? shipping.eu : shipping.pl);
  const money = (n: number) => formatMoney(n, currency, locale);

  if (done)
    return (
      <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-[1fr_360px]">
        <div>
          <Icon name="check" className="h-10 w-10 text-gold" />
          <p className="mt-6 font-display text-4xl leading-tight">{t("thanks", { number: done.number })}</p>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">{t("thanksLead")}</p>
          <Link href="/account/orders" className="mt-8 inline-flex h-12 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("seeOrder")} <Icon name="arrow" className="h-4 w-4" /></Link>
        </div>
        <div className="space-y-2 border-l-2 border-gold bg-gold/5 p-6 text-sm">
          <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("pay.title")}</p>
          <p>{t("pay.amount")}: <span className="font-mono">{money(done.total)}</span></p>
          <p>{t("pay.reference")}: <span className="font-mono">HOV-{done.number}</span></p>
          {payment.iban ? <p>{t("pay.transfer")}: <span className="font-mono">{payment.iban}</span> · {payment.holder}</p> : <p className="text-muted">{t("pay.soon")}</p>}
          {payment.blik_phone && <p>{t("pay.blik")}: <span className="font-mono">{payment.blik_phone}</span></p>}
          {payment.note && <p className="text-muted">{payment.note}</p>}
        </div>
      </div>
    );

  if (!items.length)
    return (
      <div className="mt-12 border border-dashed border-hairline p-12 text-center">
        <p className="font-display text-2xl italic">{t("empty")}</p>
        <Link href="/shop" className="mt-6 inline-block border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase">{t("browse")}</Link>
      </div>
    );

  return (
    <form
      className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_420px]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "");
        setError("");
        start(async () => {
          const r = await placeOrder({
            productIds: items.map((i) => i.id),
            method,
            currency,
            notes: s("notes"),
            address: { name: s("name"), phone: s("phone"), line1: s("line1"), line2: s("line2"), city: s("city"), postcode: s("postcode"), country: s("country") },
          });
          if (r.ok) {
            setDone({ number: r.number, total: subtotal + ship });
            clear();
          } else setError(t(`errors.${r.error}`));
        });
      }}
    >
      <div className="space-y-12">
        <fieldset>
          <legend className="mb-6 text-[11px] tracking-[0.28em] text-muted uppercase">{t("delivery")}</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(["pl", "eu", "pickup"] as Method[]).map((m) => {
              const price = m === "pickup" ? 0 : rate(m === "eu" ? shipping.eu : shipping.pl);
              return (
                <label key={m} className={cn("cursor-pointer border p-4 transition-colors", method === m ? "border-gold bg-gold/5" : "border-hairline hover:border-ink")}>
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                  <span className="block text-sm font-medium">{t(`methods.${m}.title`)}</span>
                  <span className="mt-1 block text-xs text-muted">{t(`methods.${m}.note`)}</span>
                  <span className="mt-3 block font-mono text-xs">{price ? money(price) : t("free")}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="grid grid-cols-1 gap-7 sm:grid-cols-2">
          <legend className="mb-6 text-[11px] tracking-[0.28em] text-muted uppercase">{method === "pickup" ? t("contact") : t("address")}</legend>
          <label className="block"><span className={labelClass}>{t("fields.name")}</span><input name="name" required defaultValue={initial.name} autoComplete="name" className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{t("fields.phone")}</span><input name="phone" required type="tel" defaultValue={initial.phone} autoComplete="tel" className={fieldClass} /></label>
          {method !== "pickup" && (
            <>
              <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.line1")}</span><input name="line1" required defaultValue={initial.line1} autoComplete="address-line1" className={fieldClass} /></label>
              <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.line2")}</span><input name="line2" defaultValue={initial.line2} autoComplete="address-line2" className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{t("fields.postcode")}</span><input name="postcode" required defaultValue={initial.postcode} autoComplete="postal-code" className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{t("fields.city")}</span><input name="city" required defaultValue={initial.city} autoComplete="address-level2" className={fieldClass} /></label>
              <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.country")}</span><input name="country" required defaultValue={initial.country || (method === "pl" ? "Polska" : "")} autoComplete="country-name" className={fieldClass} /></label>
            </>
          )}
          <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.notes")}</span><textarea name="notes" rows={3} maxLength={2000} className={`${fieldClass} h-auto py-3`} /></label>
        </fieldset>
      </div>

      <aside className="h-fit border border-hairline p-6 lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)]">
        <p className="mb-5 text-[11px] tracking-[0.28em] text-muted uppercase">{t("summary")}</p>
        <ul className="divide-y divide-hairline">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-3">
              <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden bg-[#0C0B0D]">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display">{i.title}</p>
                <button type="button" onClick={() => remove(i.id)} className="text-[10px] tracking-[0.2em] text-muted uppercase hover:text-ink">{t("remove")}</button>
              </div>
              <p className="font-mono text-sm">{money(currency === "EUR" ? i.priceEur : i.price)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">{t("subtotal")}</dt><dd className="font-mono">{money(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t("shipping")}</dt><dd className="font-mono">{ship ? money(ship) : t("free")}</dd></div>
          <div className="flex justify-between border-t border-hairline pt-3 text-base"><dt>{t("total")}</dt><dd className="font-mono">{money(subtotal + ship)}</dd></div>
        </dl>
        {error && <p role="alert" className="mt-4 border-l-2 border-red-700 pl-3 text-sm text-red-800 dark:text-red-300">{error}</p>}
        <button type="submit" disabled={pending} className="mt-6 inline-flex h-14 w-full items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.28em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-50">
          <Icon name="lock" className="h-4 w-4" /> {pending ? t("placing") : t("place")}
        </button>
        <p className="mt-3 text-xs leading-relaxed text-muted">{t("legal")}</p>
      </aside>
    </form>
  );
}
