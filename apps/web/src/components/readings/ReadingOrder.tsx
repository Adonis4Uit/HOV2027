"use client";
import { useClosed } from "@/components/ui/EmergencyNote";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fieldClass, labelClass } from "@/components/auth/AuthShell";
import { ForWhomBar, useForWhom } from "@/components/auth/ForWhom";
import { useBag } from "@/components/bag/BagProvider";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { QuestionHints } from "@/components/mine/RightQuestion";
import { Link, useRouter } from "@/i18n/navigation";
import { orderReading } from "@/lib/actions/shop";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PointsPay } from "@/components/pay/PointsPay";
import { TestPay } from "@/components/sim/TestPay";
import { cn } from "@/lib/cn";
import { READING_KINDS, type ReadingKind } from "@/lib/reading-kinds";
import type { Payment, ReadingPrices } from "@/lib/settings";

const LANGS = [
  { l: "pl", n: "Polski" },
  { l: "en", n: "English" },
  { l: "it", n: "Italiano" },
] as const;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Brings a block to the top of the screen, below the sticky header. */
function toTop(el: HTMLElement | null) {
  if (!el) return;
  const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hov-header-h")) || 80;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - h - 16, behavior: "smooth" });
}

/**
 * Ordering a reading, in three steps: who it is for → language and e-mail → summary and payment.
 * `single` shows only the order panel for one reading (on its detail page).
 */
export function ReadingOrder({ prices, payment, initialKind, money, single }: { prices: ReadingPrices; payment: Payment; initialKind: ReadingKind; money: Record<string, string>; single?: boolean }) {
  const t = useTranslations("Readings");
  const to = useTranslations("ReadingOrder");
  const tc = useTranslations("Calculator.form");
  const tp = useTranslations("Checkout.pay");
  const fmt = useFormatter();
  const locale = useLocale(), router = useRouter();
  const { user, profile } = useAuth();
  const { currency } = useBag();
  const { media } = useSiteUi();
  const [kind, setKind] = useState<ReadingKind>(initialKind);
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [city, setCity] = useState<CityOption | null>(null);
  const [lang, setLang] = useState(locale);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState(""), hints = useFeature("rightQuestion");
  const [done, setDone] = useState<{ id: string; number: number } | null>(null);
  // The confirmation replaces the form: bring the page to its top once it is drawn (not before: it would miss it).
  useEffect(() => {
    if (!done) return;
    const id = requestAnimationFrame(() => {
      const el = top.current;
      const h = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hov-header-h")) || 80;
      window.scrollTo({ top: el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - h - 24) : 0, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [done]);
  const [error, setError] = useState(""), closed = useClosed("pay");
  const [pending, start] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const fw = useForWhom((p) => {
    setName(p.name);
    setDate(p.date);
    setTime(p.time);
    setCity(p.city);
  });
  // The page is cached: a link like /readings?kind=matrix#order picks its reading here;
  // ?for=other opens it as a gift (someone else's data, the account's birth data left out).
  const gift = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    // A Venus Passport opened "for someone" (?s=1&d=&n=…): their data, never the account's.
    if (q.get("s") === "1" && /^\d{4}-\d{2}-\d{2}$/.test(q.get("d") ?? "")) {
      gift.current = true;
      setName((q.get("n") ?? "").slice(0, 80));
      setDate(q.get("d")!);
      if (/^\d{2}:\d{2}$/.test(q.get("t") ?? "")) setTime(q.get("t")!);
      const c = /^\d+$/.test(q.get("c") ?? "") ? q.get("c") : null;
      if (c) fetch(`/api/cities?id=${c}`).then((r) => r.json()).then((j) => j.cities?.[0] && setCity(j.cities[0])).catch(() => {});
    } else if (q.get("for") === "other") {
      gift.current = true;
      fw.setMode("other");
    }
    if (single) return;
    const k = q.get("kind");
    if (k && (READING_KINDS as string[]).includes(k)) setKind(k as ReadingKind);
    if (location.hash === "#order") setTimeout(() => toTop(panel.current), 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [single]);
  const needsPlace = kind === "astral" || kind === "complete";
  const price = (k: ReadingKind) => money[`${k}-${currency}`] ?? "";

  // The account fills the form once: name, birth data and the address for the confirmation.
  const filled = useRef(false);
  useEffect(() => {
    if (filled.current || !profile) return;
    filled.current = true;
    setEmail((e) => e || profile.email || "");
    if (gift.current) return;
    setName((n) => n || profile.full_name || "");
    if (profile.birth_date) {
      setDate((d) => d || profile.birth_date!);
      setTime((x) => x || (profile.birth_time ?? "").slice(0, 5));
    }
  }, [profile]);
  useEffect(() => {
    if (gift.current || !profile?.birth_city_id || city) return;
    fetch(`/api/cities?id=${profile.birth_city_id}`).then((r) => r.json()).then((d) => setCity((c) => c ?? d.cities?.[0] ?? null)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.birth_city_id]);

  const go = (n: number) => {
    setError("");
    setStep(n);
    requestAnimationFrame(() => toTop(panel.current));
  };
  const check1 = () => {
    if (name.trim().length < 2) return setError(to("errName"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError(to("errDate"));
    if (needsPlace && time && !city) return setError(to("errCity"));
    go(2);
  };
  const check2 = () => {
    if (!EMAIL.test(email.trim())) return setError(to("errEmail"));
    go(3);
  };
  const submit = () =>
    start(async () => {
      setError("");
      const input = {
        kind,
        currency,
        email: email.trim(),
        note,
        subject: { name: name.trim(), date, time: needsPlace ? time : "", cityId: needsPlace && city ? String(city.id) : "", city: needsPlace && city ? `${city.name}, ${city.country}` : "", lang, locale, for: fw.mode },
      };
      // Straight to the database from the browser (the rules are in order_reading_v2): an order never fails because
      // the site was updated while the page was open. The server action stays as the fallback.
      let r: Awaited<ReturnType<typeof orderReading>>;
      try {
        const { data, error } = await supabaseBrowser().rpc("order_reading_v2", { p_kind: input.kind, p_subject: input.subject, p_currency: input.currency === "EUR" ? "EUR" : "PLN", p_email: input.email || null, p_note: input.note.slice(0, 1000) || null });
        const row = (data as { reading_id: string; reading_number: number }[] | null)?.[0];
        if (error) r = { ok: false, error: error.message.includes("bad_email") ? "email" : "generic" };
        else if (row) r = { ok: true, id: row.reading_id, number: row.reading_number };
        else r = await orderReading(input);
      } catch {
        r = { ok: false, error: "generic" };
      }
      if (r.ok) setDone({ id: r.id, number: r.number });
      else setError(r.error === "email" ? to("errEmail") : closed || t("error"));
    });

  const prettyDate = (d: string) => (d ? fmt.dateTime(new Date(`${d}T12:00:00`), { dateStyle: "long" }) : "—");
  const includes = t.raw(`kinds.${kind}.includes`) as string[];

  /* ——— After ordering ——— */
  if (done)
    return (
      <div ref={top} className="mx-auto max-w-3xl scroll-mt-32">
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 animate-[hov-pop_.6s_ease-out] items-center justify-center rounded-full border border-gold text-gold"><Icon name="check" className="h-7 w-7" /></span>
          <p className="mt-6 font-display text-[clamp(2.2rem,6vw,3.4rem)] leading-tight">{t("thanks", { number: done.number })}</p>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{to("doneLead", { email: email.trim() })}</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="border border-hairline p-6">
            <p className={labelClass}>{to("summary")}</p>
            <p className="mt-3 font-display text-2xl">{t(`kinds.${kind}.title`)}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">{to("for")}</dt><dd className="text-right">{name}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">{to("lang")}</dt><dd>{LANGS.find((x) => x.l === lang)?.n}</dd></div>
              <div className="flex justify-between gap-4 border-t border-hairline pt-2"><dt className="text-muted">{tp("amount")}</dt><dd className="font-mono">{price(kind)}</dd></div>
            </dl>
          </div>
          <div className="border-l-2 border-gold bg-gold/5 p-6 text-sm">
            <p className={labelClass}>{tp("title")}</p>
            <p className="mt-3">{tp("amount")}: <span className="font-mono">{price(kind)}</span></p>
            <p className="mt-1">{tp("reference")}: <span className="font-mono">HOV-R{done.number}</span></p>
            {payment.iban ? <p className="mt-1">{tp("transfer")}: <span className="font-mono break-all">{payment.iban}</span> · {payment.holder}</p> : <p className="mt-2 text-muted">{tp("soon")}</p>}
            {payment.blik_phone && <p className="mt-1">{tp("blik")}: <span className="font-mono">{payment.blik_phone}</span></p>}
            {payment.note && <p className="mt-2 text-xs text-muted">{payment.note}</p>}
            <TestPay kind="reading" id={done.id} title={`HOV-R${done.number}`} className="pt-4" />
          </div>
          <PointsPay kind="reading" id={done.id} pln={Number(prices[kind]?.PLN ?? 0)} item={kind} uid={user?.id} onPaid={() => router.push("/account/readings")} className="mt-5 text-left" />
        </div>
        <Timeline active={1} />
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/account/readings" className="inline-flex h-12 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("toAccount")}</Link>
          <Link href="/readings" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{to("more")}</Link>
        </div>
      </div>
    );

  const stepHead = (n: number, label: string, summary?: string) => (
    <button type="button" disabled={n > step} onClick={() => n < step && go(n)} className="flex w-full items-center gap-4 text-left disabled:cursor-default">
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs transition-all duration-500", n < step ? "border-gold bg-gold text-ink" : n === step ? "border-ink" : "border-hairline text-muted")}>
        {n < step ? <Icon name="check" className="h-4 w-4" /> : n}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[11px] tracking-[0.24em] uppercase", n === step ? "text-ink" : "text-muted")}>{label}</span>
        {summary && n < step && <span className="block truncate text-sm text-muted">{summary}</span>}
      </span>
      {n < step && <span className="text-[11px] tracking-[0.16em] text-gold uppercase">{to("edit")}</span>}
    </button>
  );

  const orderPanel = (
    <aside ref={panel} id="order" className="h-fit scroll-mt-32 border border-hairline bg-bg p-6 md:p-8 lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)]">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-display text-2xl leading-tight">{t(`kinds.${kind}.title`)}</p>
        <p className="font-mono text-lg">{price(kind)}</p>
      </div>
      <div className="mt-4 h-px w-full bg-hairline"><span className="block h-px bg-gold transition-all duration-700" style={{ width: `${(Math.min(step, 3) / 3) * 100}%` }} /></div>
      {!user ? (
        <div className="mt-6">
          <p className="font-display text-xl leading-snug italic">{t("signIn")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/login?next=${encodeURIComponent(`/readings?kind=${kind}#order`)}`} className="inline-flex h-11 items-center bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("login")}</Link>
            <Link href={`/register?next=${encodeURIComponent(`/readings?kind=${kind}#order`)}`} className="inline-flex h-11 items-center border border-ink px-6 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("register")}</Link>
          </div>
          <Timeline active={0} compact />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* 1 — who */}
          <div>
            {stepHead(1, t("forWhom"), name && `${name} · ${prettyDate(date)}`)}
            {step === 1 && (
              <div className="mt-5 animate-[hov-fade-in_.5s_both] space-y-5">
                <ForWhomBar fw={fw} />
                <label className="block"><span className={labelClass}>{t("name")}</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{tc("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} /></label>
                {needsPlace && (
                  <>
                    <label className="block"><span className={labelClass}>{tc("time")} · {tc("optional")}</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldClass} /></label>
                    <CityField tone="light" label={tc("city")} hint={tc("cityHint")} placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={city} onChange={setCity} />
                  </>
                )}
                <button type="button" onClick={check1} className="inline-flex h-12 w-full items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{to("next")} →</button>
              </div>
            )}
          </div>
          {/* 2 — language and e-mail */}
          <div className="border-t border-hairline pt-6">
            {stepHead(2, to("step2"), `${LANGS.find((x) => x.l === lang)?.n} · ${email}`)}
            {step === 2 && (
              <div className="mt-5 animate-[hov-fade-in_.5s_both] space-y-5">
                <div>
                  <span className={labelClass}>{to("lang")}</span>
                  <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup">
                    {LANGS.map((x) => (
                      <button key={x.l} type="button" role="radio" aria-checked={lang === x.l} onClick={() => setLang(x.l)} className={cn("h-11 border text-sm transition-colors", lang === x.l ? "border-gold bg-gold/10" : "border-hairline hover:border-ink")}>{x.n}</button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className={labelClass}>{to("email")}</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={200} className={fieldClass} />
                  <span className="mt-2 block text-xs leading-relaxed text-muted">{to("emailHint")}</span>
                </label>
                <label className="block">
                  <span className={labelClass}>{to("note")} · {tc("optional")}</span>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} placeholder={to("notePh")} className="mt-2 w-full resize-y border border-hairline bg-transparent p-3 text-sm focus:border-gold focus:outline-none" />
                  {hints && note.includes("?") && <QuestionHints q={note} onUse={setNote} className="mt-5" />}
                </label>
                <button type="button" onClick={check2} className="inline-flex h-12 w-full items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{to("review")} →</button>
              </div>
            )}
          </div>
          {/* 3 — summary */}
          <div className="border-t border-hairline pt-6">
            {stepHead(3, to("summary"))}
            {step === 3 && (
              <div className="mt-5 animate-[hov-fade-in_.5s_both] space-y-5">
                <ul className="space-y-1.5 text-sm">
                  {includes.map((x) => <li key={x} className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{x}</li>)}
                </ul>
                <dl className="space-y-2 border-y border-hairline py-4 text-sm">
                  <div className="flex justify-between gap-4"><dt className="text-muted">{to("for")}</dt><dd className="text-right">{name}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-muted">{tc("date")}</dt><dd className="text-right">{prettyDate(date)}{needsPlace && time ? ` · ${time}` : ""}</dd></div>
                  {needsPlace && <div className="flex justify-between gap-4"><dt className="text-muted">{tc("city")}</dt><dd className="text-right">{city ? `${city.name}, ${city.country}` : "—"}</dd></div>}
                  <div className="flex justify-between gap-4"><dt className="text-muted">{to("lang")}</dt><dd>{LANGS.find((x) => x.l === lang)?.n}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-muted">{to("email")}</dt><dd className="truncate text-right">{email}</dd></div>
                  {note && <div className="flex justify-between gap-4"><dt className="text-muted">{to("note")}</dt><dd className="line-clamp-2 text-right">{note}</dd></div>}
                  <div className="flex justify-between gap-4 pt-2"><dt className="font-display text-lg">{to("total")}</dt><dd className="font-mono text-lg">{price(kind)}</dd></div>
                </dl>
                <div className="text-xs leading-relaxed text-muted">
                  <p className="text-[11px] tracking-[0.18em] text-ink uppercase">{to("payHow")}</p>
                  <p className="mt-2">{to("payText")}</p>
                  <p className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-full border border-hairline px-2.5 py-1">{tp("transfer")}</span>
                    {payment.blik_phone && <span className="rounded-full border border-hairline px-2.5 py-1">BLIK</span>}
                  </p>
                </div>
                <button type="button" onClick={submit} disabled={pending} className="inline-flex h-14 w-full items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.28em] text-bg uppercase hover:bg-plum disabled:opacity-50">
                  <Icon name="reading" className="h-4 w-4" /> {pending ? t("ordering") : t("order", { price: price(kind) })}
                </button>
                <p className="text-center text-[11px] text-muted">{to("noCharge")}</p>
              </div>
            )}
          </div>
          {error && <p role="alert" className="animate-[hov-pop_.4s_ease-out] text-sm text-red-700">{error}</p>}
        </div>
      )}
    </aside>
  );

  if (single) return <div ref={top}>{orderPanel}</div>;

  return (
    <div ref={top} className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_440px]">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {READING_KINDS.map((k) => (
          <div
            key={k}
            id={`reading-${k}`}
            role="button"
            tabIndex={0}
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              if (window.innerWidth < 1024) requestAnimationFrame(() => toTop(panel.current));
            }}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setKind(k))}
            className={cn("group relative flex scroll-mt-28 cursor-pointer flex-col border p-6 text-left transition-all duration-500", kind === k ? "border-gold bg-gold/5" : "border-hairline hover:-translate-y-0.5 hover:border-ink", k === "complete" && "sm:col-span-2")}
          >
            {k === "complete" && <span className="absolute -top-3 left-6 z-10 bg-gold px-3 py-1 text-[11px] font-semibold tracking-[0.13em] text-ink uppercase">{t("best")}</span>}
            {media?.[`kind.${k}`] && (
              <span className={cn("relative -mx-6 -mt-6 mb-5 block overflow-hidden bg-[#0C0B0D]", k === "complete" ? "aspect-[16/7]" : "aspect-[16/9]")}>
                <Image src={media[`kind.${k}`]!} alt="" fill sizes="(min-width: 640px) 40vw, 100vw" className={cn("object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-105", kind === k ? "opacity-100" : "opacity-80")} />
                <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                <Link
                  href={`/readings/${k}`}
                  onClick={(e) => e.stopPropagation()}
                  className="hov-shine absolute top-4 right-4 inline-flex items-center gap-2 overflow-hidden rounded-full border border-white/40 bg-black/35 px-4 py-2 text-[11px] tracking-[0.18em] text-white uppercase backdrop-blur-md transition-all duration-500 hover:bg-white hover:text-ink"
                >
                  <span className="relative flex h-2 w-2"><span className="absolute inset-0 animate-ping rounded-full bg-gold opacity-75" /><span className="relative h-2 w-2 rounded-full bg-gold" /></span>
                  {to("discover")} →
                </Link>
                {kind === k && <span className="absolute right-4 bottom-4 flex h-8 w-8 animate-[hov-pop_.4s_ease-out] items-center justify-center rounded-full bg-gold text-ink"><Icon name="check" className="h-4 w-4" /></span>}
              </span>
            )}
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
            <span className="mt-5 flex items-center justify-between border-t border-hairline pt-4 text-[11px] tracking-[0.18em] uppercase">
              <span className={kind === k ? "text-gold" : "text-muted"}>{kind === k ? to("chosen") : to("choose")}</span>
              <Link href={`/readings/${k}`} onClick={(e) => e.stopPropagation()} className="text-ink underline-offset-4 hover:underline">{to("details")}</Link>
            </span>
          </div>
        ))}
      </div>
      {orderPanel}
    </div>
  );
}

/** Order → pay → we confirm → it opens: the same four steps everywhere. */
export function Timeline({ active, compact }: { active: number; compact?: boolean }) {
  const to = useTranslations("ReadingOrder");
  const steps = to.raw("steps") as { t: string; d: string }[];
  return (
    <ol className={cn("relative grid gap-6", compact ? "mt-8" : "mt-12 md:grid-cols-4")} data-stagger>
      {steps.map((s, i) => (
        <li key={s.t} className="relative flex gap-4 md:block" style={{ ["--i" as string]: i }}>
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono text-xs", i < active ? "border-gold bg-gold text-ink" : i === active ? "border-gold text-gold" : "border-hairline text-muted")}>
            {i < active ? <Icon name="check" className="h-4 w-4" /> : i + 1}
          </span>
          <span className="block md:mt-4">
            <span className="block font-display text-lg leading-tight">{s.t}</span>
            {!compact && <span className="mt-1 block text-sm leading-relaxed text-muted">{s.d}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
