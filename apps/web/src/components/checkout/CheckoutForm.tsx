"use client";
import { EmergencyNote, useClosed } from "@/components/ui/EmergencyNote";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { fieldClass, labelClass } from "@/components/auth/AuthShell";
import { formatMoney, useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { checkDiscount, placeOrder } from "@/lib/actions/shop";
import { TestPay } from "@/components/sim/TestPay";
import { cn } from "@/lib/cn";
import { SavedAddresses } from "./SavedAddresses";
import { cleanAddress, orderFields, type Address } from "@/lib/my-addresses";
import { newRef, useItems } from "@/lib/my-items";
import { AwayNote } from "@/components/ui/AwayNote";
import { useFeature } from "@/components/ui/SiteUi";
import { useTogether } from "@/lib/together";
import { hasConsent } from "@/lib/consent";
import { readSource } from "@/lib/source";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Payment, Shipping } from "@/lib/settings";

type Method = "pl" | "eu" | "pickup";

export function CheckoutForm({ shipping, payment, initial, gift = null }: { shipping: Shipping; payment: Payment; initial: Record<string, string>; gift?: { min: number; max: number } | null }) {
  const t = useTranslations("Checkout");
  const locale = useLocale();
  const { items, currency, clear, remove, priceOf, itemPrice } = useBag();
  const [method, setMethod] = useState<Method>(initial.country && !/pol|pl/i.test(initial.country) ? "eu" : "pl");
  const [pending, start] = useTransition();
  const [error, setError] = useState(""), closed = useClosed("pay");
  const [done, setDone] = useState<{ id: string; number: number; total: number } | null>(null);
  // The order is placed at the bottom of a long form: bring the «Thank you» into view (the page becomes much shorter).
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!done) return;
    const up = () => { const el = thanks.current; if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 220), behavior: "instant" as ScrollBehavior }); };
    up();
    const ids = [60, 300, 900].map((ms) => window.setTimeout(up, ms));
    const stop = () => ids.forEach((x) => window.clearTimeout(x));
    addEventListener("touchstart", stop, { once: true, passive: true });
    addEventListener("wheel", stop, { once: true, passive: true });
    thanks.current?.focus({ preventScroll: true });
    return () => { stop(); removeEventListener("touchstart", stop); removeEventListener("wheel", stop); };
  }, [done]);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ code: string; kind: string; discount: number } | null>(null);
  const [codeMsg, setCodeMsg] = useState("");
  const [checking, startCheck] = useTransition();
  const [isGift, setIsGift] = useState(false);
  const [giftDay, setGiftDay] = useState("");
  const tg = useTranslations("Extras.gift"), ta = useTranslations("Addresses");
  // My addresses (Account › My addresses): one tap fills the fields. The key makes the fields start again with the chosen address.
  const from45 = useFeature("saleSource"), book = useFeature("addressBook"), saved = useItems<Address>("address"), [from, setFrom] = useState<{ ref: string; a: Address | null; v: Record<string, string> }>({ ref: "", a: null, v: initial }), [keep, setKeep] = useState(false);
  const pick = (ref: string, a: Address) => { setFrom({ ref, a, v: orderFields(a) }); setKeep(false); if (a.gift) setIsGift(true); if (method === "pickup" || (method === "eu" && a.t === "point")) setMethod("pl"); if (a.t === "home" && a.country && !/pol|^pl$/i.test(a.country)) setMethod("eu"); };
  const favourite = book ? saved.items?.find((x) => x.data.fav && !x.data.gift) : undefined;
  useEffect(() => { if (favourite && !from.ref) pick(favourite.ref, favourite.data); /* only the first time */ }, [favourite?.ref]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = from.v, point = from.a?.t === "point";
  const dayIso = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  // A code from a referral link (?ref=…) or ?code=… waits here, ready to apply.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("hov.code");
      if (saved) setCode(saved);
    } catch {
      /* storage blocked */
    }
  }, []);

  const subtotal = items.reduce((s, i) => s + itemPrice(i), 0);
  const rate = priceOf;
  const ship = applied?.kind === "shipping" || method === "pickup" || subtotal >= rate(shipping.free_over) ? 0 : rate(method === "eu" ? shipping.eu : shipping.pl);
  // Sign capsule (Admin › Venus Lab): same-sign pieces together get a discount; the server applies the same rule.
  // The whole look (three different kinds) is the other house discount: the higher of the two counts (lib/together.ts).
  const joined = useTogether(items.map((i) => i.id), currency), capsule = joined && joined.kind !== "soon" ? joined : null;
  const codeOff = applied && applied.kind !== "shipping" ? Math.min(applied.discount, subtotal) : 0;
  const capsuleOff = capsule ? Math.min(capsule.amount, Math.max(subtotal - codeOff, 0)) : 0;
  const discount = codeOff + capsuleOff;
  const total = Math.max(subtotal - discount, 0) + ship;
  const tsg = useTranslations("SignsIn"), tt = useTranslations("LookPrice");
  const apply = () =>
    startCheck(async () => {
      setCodeMsg("");
      if (!code.trim()) return;
      const r = await checkDiscount(code, items.map((i) => i.id), currency);
      if (r.ok) {
        setApplied({ code: r.code, kind: r.kind, discount: r.discount });
        setCodeMsg(t("code.applied"));
      } else {
        setApplied(null);
        setCodeMsg(t(`code.errors.${["invalid", "expired", "not_started", "used_up", "already_used", "first_order", "min_subtotal", "own_code", "auth_required"].includes(r.error) ? r.error : "invalid"}`));
      }
    });
  const money = (n: number) => formatMoney(n, currency, locale);

  if (done)
    return (
      <div ref={thanks} tabIndex={-1} role="status" className="mt-12 grid grid-cols-1 gap-10 outline-none md:grid-cols-[1fr_360px]">
        <div>
          <Icon name="check" className="h-10 w-10 text-gold" />
          <p className="mt-6 font-display text-4xl leading-tight">{t("thanks", { number: done.number })}</p>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">{t("thanksLead")}</p>
          <AwayNote place="shop" className="mt-5 max-w-lg" />
          <Link href="/account/orders" className="mt-8 inline-flex h-12 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("seeOrder")} <Icon name="arrow" className="h-4 w-4" /></Link>
        </div>
        <div className="space-y-2 border-l-2 border-gold bg-gold/5 p-6 text-sm">
          <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("pay.title")}</p>
          <p>{t("pay.amount")}: <span className="font-mono">{money(done.total)}</span></p>
          <p>{t("pay.reference")}: <span className="font-mono">HOV-{done.number}</span></p>
          {payment.iban ? <p>{t("pay.transfer")}: <span className="font-mono">{payment.iban}</span> · {payment.holder}</p> : <p className="text-muted">{t("pay.soon")}</p>}
          {payment.blik_phone && <p>{t("pay.blik")}: <span className="font-mono">{payment.blik_phone}</span></p>}
          {payment.note && <p className="text-muted">{payment.note}</p>}
          <TestPay kind="order" id={done.id} title={`HOV-${done.number}`} to="/account/orders" className="pt-3" />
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
            address: { name: s("name"), phone: s("phone"), line1: s("line1"), line2: s("line2"), city: s("city"), postcode: s("postcode"), country: s("country"), ...(point && method !== "pickup" ? { point: v.point ?? "", net: v.net ?? "" } : {}) },
            code: applied?.code,
            deliverOn: gift && isGift && giftDay ? giftDay : null,
          });
          if (r.ok) {
            if (book && keep && method !== "pickup" && s("line1")) void saved.put(newRef(), cleanAddress({ l: (isGift && s("name")) || s("city"), t: "home", name: s("name"), phone: s("phone"), line1: s("line1"), line2: s("line2"), city: s("city"), postcode: s("postcode"), country: s("country"), gift: isGift, fav: !isGift && !saved.items?.length }));
            // What brought her here, if she said yes to «Statistics» (C45).
            const src = from45 && hasConsent("analytics") ? readSource() : null;
            if (src) void supabaseBrowser().rpc("order_source" as never, { p_order: r.id, p_data: src } as never).then(() => undefined, () => undefined);
            setDone({ id: r.id, number: r.number, total });
            clear();
            try {
              localStorage.removeItem("hov.code");
            } catch {
              /* storage blocked */
            }
          } else if (r.error.startsWith("code_")) {
            setApplied(null);
            setError(t(`code.errors.${r.error.slice(5)}`));
          } else setError((r.error === "generic" && closed) || t(`errors.${["auth", "unavailable", "held", "closed", "empty"].includes(r.error) ? r.error : "generic"}`));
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
          <AwayNote place="shop" className="mt-4" /><EmergencyNote k="pay" className="mt-4" />
        </fieldset>
        <fieldset key={from.ref || "own"} className="grid grid-cols-1 gap-7 sm:grid-cols-2">
          <legend className="mb-6 text-[11px] tracking-[0.28em] text-muted uppercase">{method === "pickup" ? t("contact") : t("address")}</legend>
          {book && method !== "pickup" && !!saved.items?.length && <SavedAddresses items={saved.items} now={from.ref} pick={pick} other={() => setFrom({ ref: "-", a: null, v: { country: "Polska" } })} />}
          <label className="block"><span className={labelClass}>{t("fields.name")}</span><input name="name" required defaultValue={v.name} autoComplete="name" className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{t("fields.phone")}</span><input name="phone" required type="tel" defaultValue={v.phone} autoComplete="tel" className={fieldClass} /></label>
          {method !== "pickup" && (
            <>
              <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.line1")}</span><input name="line1" required defaultValue={v.line1} autoComplete="address-line1" className={fieldClass} /></label>
              <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.line2")}</span><input name="line2" defaultValue={v.line2} autoComplete="address-line2" className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{t("fields.postcode")}</span><input name="postcode" required={!point} defaultValue={v.postcode} autoComplete="postal-code" className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{t("fields.city")}</span><input name="city" required defaultValue={v.city} autoComplete="address-level2" className={fieldClass} /></label>
              <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.country")}</span><input name="country" required defaultValue={v.country || (method === "pl" ? "Polska" : "")} autoComplete="country-name" className={fieldClass} /></label>
              {book && !from.a && <label className="flex cursor-pointer items-start gap-3 text-[16px] sm:col-span-2"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" />{ta("keep")}</label>}
            </>
          )}
          <label className="block sm:col-span-2"><span className={labelClass}>{t("fields.notes")}</span><textarea name="notes" rows={3} maxLength={2000} className={`${fieldClass} h-auto py-3`} /></label>
          {gift && method !== "pickup" && (
            <div className="rounded-2xl border border-hairline p-5 sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} className="mt-1 h-4 w-4 accent-[#C9A46A]" />
                <span>
                  <span className="flex items-center gap-2 text-sm font-medium"><Icon name="gift" className="h-4 w-4 text-gold" /> {tg("title")}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted">{tg("text")}</span>
                </span>
              </label>
              {isGift && (
                <label className="mt-4 block">
                  <span className={labelClass}>{tg("date")}</span>
                  <input type="date" required min={dayIso(gift.min)} max={dayIso(gift.max)} value={giftDay} onChange={(e) => setGiftDay(e.target.value)} className={fieldClass} />
                  <span className="mt-2 block text-xs text-muted">{tg("hint", { min: gift.min })}</span>
                </label>
              )}
            </div>
          )}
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
                <button type="button" onClick={() => remove(i.id)} className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{t("remove")}</button>
              </div>
              <p className="font-mono text-sm">{money(itemPrice(i))}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-hairline pt-4">
          <span className={labelClass}>{t("code.label")}</span>
          <div className="mt-2 flex gap-2">
            <input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setApplied(null); setCodeMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} placeholder="VENUS-10" className="h-11 min-w-0 flex-1 border border-hairline bg-transparent px-3 font-mono text-sm tracking-wider uppercase focus:border-gold focus:outline-none" />
            <button type="button" onClick={apply} disabled={checking || !code.trim()} className="h-11 shrink-0 border border-ink px-4 text-[11px] tracking-[0.16em] uppercase transition-colors hover:bg-ink hover:text-bg disabled:opacity-40">{checking ? "…" : t("code.apply")}</button>
          </div>
          {codeMsg && <p className={cn("mt-2 text-xs", applied ? "text-gold" : "text-red-700 dark:text-red-300")}>{codeMsg}</p>}
        </div>
        <dl className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">{t("subtotal")}</dt><dd className="font-mono">{money(subtotal)}</dd></div>
          {codeOff > 0 && <div className="flex justify-between text-plum dark:text-gold"><dt>{t("code.discount")} · <span className="font-mono">{applied?.code}</span></dt><dd className="font-mono">−{money(codeOff)}</dd></div>}
          {capsuleOff > 0 && capsule && <div className="flex justify-between gap-3 text-plum dark:text-gold"><dt>{capsule.kind === "look" ? tt("line", { n: capsule.n, p: capsule.percent }) : t("capsule", { n: capsule.n, sign: (() => { try { return tsg(capsule.sign as "aries"); } catch { return capsule.sign; } })() })}</dt><dd className="font-mono">−{money(capsuleOff)}</dd></div>}
          {joined?.kind === "soon" && <p className="text-[14px] leading-relaxed text-muted">{tt("soon", { n: joined.missing, p: joined.percent })}</p>}
          <div className="flex justify-between"><dt className="text-muted">{t("shipping")}</dt><dd className="font-mono">{ship ? money(ship) : t("free")}</dd></div>
          <div className="flex justify-between border-t border-hairline pt-3 text-base"><dt>{t("total")}</dt><dd className="font-mono">{money(total)}</dd></div>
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
