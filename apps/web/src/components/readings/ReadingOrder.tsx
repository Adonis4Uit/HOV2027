"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { fieldClass, labelClass } from "@/components/auth/AuthShell";
import { useBag } from "@/components/bag/BagProvider";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { orderReading } from "@/lib/actions/shop";
import { cn } from "@/lib/cn";
import type { Payment, ReadingKind, ReadingPrices } from "@/lib/settings";

const KINDS: ReadingKind[] = ["complete", "matrix", "astral", "numerology"];

export function ReadingOrder({ prices, payment, initialKind, money }: { prices: ReadingPrices; payment: Payment; initialKind: ReadingKind; money: Record<string, string> }) {
  const t = useTranslations("Readings");
  const tc = useTranslations("Calculator.form");
  const tp = useTranslations("Checkout.pay");
  const { user, profile } = useAuth();
  const { currency } = useBag();
  const [kind, setKind] = useState<ReadingKind>(initialKind);
  const [city, setCity] = useState<CityOption | null>(null);
  const [done, setDone] = useState<{ number: number } | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const birth = useBirth();
  useEffect(() => {
    if (birth.ready && birth.city) setCity((c) => c ?? birth.city);
  }, [birth.ready, birth.city]);
  const price = (k: ReadingKind) => money[`${k}-${currency}`] ?? "";

  if (done)
    return (
      <div className="mx-auto max-w-2xl text-center">
        <Icon name="check" className="mx-auto h-10 w-10 text-gold" />
        <p className="mt-6 font-display text-4xl leading-tight">{t("thanks", { number: done.number })}</p>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{t("thanksLead")}</p>
        <div className="mx-auto mt-8 max-w-md space-y-2 border-l-2 border-gold bg-gold/5 p-5 text-left text-sm">
          <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{tp("title")}</p>
          <p>{tp("amount")}: <span className="font-mono">{price(kind)}</span></p>
          <p>{tp("reference")}: <span className="font-mono">HOV-R{done.number}</span></p>
          {payment.iban ? <p>{tp("transfer")}: <span className="font-mono">{payment.iban}</span> · {payment.holder}</p> : <p className="text-muted">{tp("soon")}</p>}
          {payment.blik_phone && <p>{tp("blik")}: <span className="font-mono">{payment.blik_phone}</span></p>}
        </div>
        <Link href="/account/readings" className="mt-8 inline-flex h-12 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("toAccount")}</Link>
      </div>
    );

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_420px]">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={cn("relative flex flex-col border p-6 text-left transition-colors", kind === k ? "border-gold bg-gold/5" : "border-hairline hover:border-ink", k === "complete" && "sm:col-span-2")}
          >
            {k === "complete" && <span className="absolute -top-3 left-6 bg-gold px-3 py-1 text-[9px] font-semibold tracking-[0.24em] text-ink uppercase">{t("best")}</span>}
            <span className="flex items-baseline justify-between gap-4">
              <span className="font-display text-2xl">{t(`kinds.${k}.title`)}</span>
              <span className="font-mono text-lg">{price(k)}</span>
            </span>
            <span className="mt-3 text-sm leading-relaxed text-muted">{t(`kinds.${k}.desc`)}</span>
            <ul className="mt-4 space-y-1.5 text-sm">
              {(t.raw(`kinds.${k}.includes`) as string[]).map((x) => (
                <li key={x} className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{x}</li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <aside className="h-fit border border-hairline p-6 lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)]">
        <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("forWhom")}</p>
        {!user ? (
          <div className="mt-6">
            <p className="font-display text-xl leading-snug italic">{t("signIn")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/login?next=${encodeURIComponent(`/readings?kind=${kind}`)}`} className="inline-flex h-11 items-center bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("login")}</Link>
              <Link href={`/register?next=${encodeURIComponent(`/readings?kind=${kind}`)}`} className="inline-flex h-11 items-center border border-ink px-6 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("register")}</Link>
            </div>
          </div>
        ) : (
          <form
            className="mt-6 space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setError("");
              start(async () => {
                const r = await orderReading({
                  kind,
                  currency,
                  subject: { name: String(f.get("name") ?? ""), date: String(f.get("date") ?? ""), time: String(f.get("time") ?? ""), cityId: city ? String(city.id) : "", city: city ? `${city.name}, ${city.country}` : "" },
                });
                if (r.ok) setDone({ number: r.number });
                else setError(t("error"));
              });
            }}
          >
            <label className="block"><span className={labelClass}>{t("name")}</span><input key={profile?.full_name ?? "-"} name="name" required defaultValue={profile?.full_name ?? ""} className={fieldClass} /></label>
            <label className="block"><span className={labelClass}>{tc("date")}</span><input key={birth.date || "-"} name="date" type="date" required min="1900-01-01" defaultValue={birth.date} className={fieldClass} /></label>
            {(kind === "astral" || kind === "complete") && (
              <>
                <label className="block"><span className={labelClass}>{tc("time")} · {tc("optional")}</span><input key={birth.time || "-"} name="time" type="time" defaultValue={birth.time} className={fieldClass} /></label>
                <CityField label={tc("city")} hint={tc("cityHint")} placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={city} onChange={setCity} />
              </>
            )}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={pending} className="inline-flex h-14 w-full items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.28em] text-bg uppercase hover:bg-plum disabled:opacity-50">
              <Icon name="reading" className="h-4 w-4" /> {pending ? t("ordering") : t("order", { price: price(kind) })}
            </button>
            <p className="text-xs leading-relaxed text-muted">{t("how")}</p>
          </form>
        )}
      </aside>
    </div>
  );
}
