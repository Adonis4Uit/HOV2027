"use client";
// D6 (switch «cardVoucher»): the gift voucher with a card of the tarot. The ticket is the same for who makes it (/gifts/voucher) and for who receives it
// (/gift/<code>). Until the payments are on, the page sends a request (house_requests «voucher»): the team answers and makes the code in Admin › Discounts.
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { MiniCard, useCardName } from "@/components/mine/kit";
import { PrintButton } from "@/components/ui/PrintButton";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

export type TicketData = { card: number; value: number; to?: string; from?: string; message?: string; code?: string; until?: string | null; note?: string };

export function VoucherTicket({ d, className }: { d: TicketData; className?: string }) {
  const t = useTranslations("Voucher"), g = useTranslations("GiftCard"), fmt = useFormatter(), { name } = useCardName(), key = `c${d.card}` as "c1";
  return (
    <div data-print-area className={cn("@container text-[#F3E9DD]", className)}>
      <div className="relative grid overflow-hidden rounded-[24px] bg-[radial-gradient(120%_120%_at_12%_0%,#4b1b36_0%,#1a0f16_58%)] shadow-[0_40px_90px_-50px_rgba(0,0,0,.8)] @2xl:grid-cols-[minmax(0,.62fr)_minmax(0,1fr)] print:shadow-none">
        <div className="relative grid place-items-center px-8 pt-10 pb-8 @2xl:py-12">
          <MiniCard key={d.card} c={{ n: d.card }} sizes="300px" className="!w-[min(62%,230px)] animate-[hov-voucher_.7s_cubic-bezier(.2,.8,.2,1)] shadow-[0_30px_60px_-22px_rgba(0,0,0,.9)] motion-reduce:animate-none @2xl:!w-[min(84%,270px)]" />
        </div>
        {/* The tear line: across on a phone, down on a wide ticket, with the two half circles cut in the paper. */}
        <div className="relative border-t border-dashed border-[#C9A46A]/45 px-7 pt-9 pb-9 @2xl:border-t-0 @2xl:border-l @2xl:px-11 @2xl:py-12">
          <span aria-hidden className="absolute top-0 -left-3 h-6 w-6 -translate-y-1/2 rounded-full bg-bg @2xl:-top-3 @2xl:left-0 @2xl:-translate-x-1/2 @2xl:translate-y-0" /><span aria-hidden className="absolute top-0 -right-3 h-6 w-6 -translate-y-1/2 rounded-full bg-bg @2xl:top-auto @2xl:right-auto @2xl:-bottom-3 @2xl:left-0 @2xl:-translate-x-1/2 @2xl:translate-y-0" />
          <p className="text-[16px] text-[#E3C98F]">House of Venus</p>
          <p className="mt-3 font-display text-[clamp(3rem,13cqw,5.4rem)] leading-[0.9]">{fmt.number(d.value, { style: "currency", currency: "PLN", maximumFractionDigits: 0 })}</p>
          <dl className="mt-7 flex flex-wrap gap-x-12 gap-y-4">{([["to", d.to], ["from", d.from]] as const).map(([k, v]) => v?.trim() ? <div key={k} className="min-w-0"><dt className="text-[15px] opacity-65">{g(k)}</dt><dd className="mt-0.5 font-display text-[26px] leading-tight [overflow-wrap:anywhere]">{v}</dd></div> : null)}</dl>
          <p className="mt-8 border-t border-white/15 pt-6 font-display text-[23px] leading-snug"><CardName t={name({ n: d.card })} />. <span className="text-[#E3C98F] italic">{t(key)}</span></p>
          {d.message?.trim() && <p className="mt-5 text-[17px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] opacity-90">{d.message}</p>}
          {d.code ? <div className="mt-8"><p className="text-[15px] opacity-65">{g("code")}</p><p className="mt-1 text-[clamp(1.35rem,6cqw,1.9rem)] tracking-[0.08em] text-[#E3C98F]">{d.code}</p><p className="mt-3 max-w-md text-[15.5px] leading-relaxed opacity-75">{g("how")}{d.until ? ` ${g("until", { date: fmt.dateTime(new Date(d.until), { dateStyle: "long" }) })}` : ""}</p></div> : d.note && <p className="mt-8 text-[15.5px] opacity-65">{d.note}</p>}
        </div>
      </div>
    </div>
  );
}

const AMOUNTS = [100, 200, 300, 500, 1000];
type Row = { id: string; title: string; status: string; reply: string | null; created_at: string };
export function VoucherMaker() {
  const t = useTranslations("Voucher"), r = useTranslations("Lab.requests"), on = useFeature("cardVoucher"), locale = useLocale(), fmt = useFormatter(), id = useId(), { user, profile } = useAuth(), { name } = useCardName();
  const [d, setD] = useState<TicketData>({ card: 3, value: 200, to: "", from: "", message: "" }), [own, setOwn] = useState(false), [st, setSt] = useState<"" | "busy" | "sent" | "error" | "tooMany">(""), [rows, setRows] = useState<Row[]>([]);
  const set = (x: Partial<TicketData>) => { setD((s) => ({ ...s, ...x })); setSt(""); };
  const tb = () => supabaseBrowser().from("house_requests" as never);
  const load = useCallback(async () => { if (!user) return setRows([]); const { data } = await supabaseBrowser().from("house_requests" as never).select("id, title, status, reply, created_at").eq("user_id", user.id).eq("kind", "voucher").order("created_at", { ascending: false }).limit(20); setRows((data as unknown as Row[] | null) ?? []); }, [user]);
  useEffect(() => { void load(); }, [load]);
  // What she has written stays while she goes to sign in.
  useEffect(() => { try { const x = sessionStorage.getItem("hov.voucher"); if (x) setD((s) => ({ ...s, ...(JSON.parse(x) as TicketData) })); } catch { /* storage blocked */ } }, []);
  useEffect(() => { const n = (profile as { full_name?: string } | null)?.full_name; if (n) setD((s) => (s.from ? s : { ...s, from: n.split(" ")[0] })); }, [profile]);
  if (!on) return null;
  const ok = d.value >= 50 && d.value <= 10000 && !!d.to?.trim() && !!d.from?.trim();
  const money = (n: number) => fmt.number(n, { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user || !ok) return; setSt("busy");
    const { error } = await tb().insert({ user_id: user.id, kind: "voucher", title: `${money(d.value)} · ${name({ n: d.card })} · ${d.to}`.slice(0, 160), details: { amount: String(d.value), card: String(d.card), to: d.to!.slice(0, 80), from: d.from!.slice(0, 80), lang: locale, ...(d.message?.trim() ? { message: d.message.slice(0, 500) } : {}) } } as never);
    if (error) return setSt(error.message.includes("too_many") ? "tooMany" : "error");
    track("voucher.ask"); setSt("sent"); void load();
  };
  const field = "mt-2 h-13 w-full rounded-[14px] border border-hairline bg-transparent px-4 text-[17px] outline-none focus:border-[#C9A46A]", lab = "block text-[15.5px]";
  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
      <form onSubmit={(e) => void send(e)} className="min-w-0 space-y-9">
        <fieldset><legend className="font-display text-[clamp(1.7rem,3vw,2.3rem)] leading-tight">{t("chooseCard")}</legend>
          <div className="-mx-[var(--hov-x,20px)] mt-5 flex snap-x gap-3 overflow-x-auto scroll-px-[var(--hov-x,20px)] px-[var(--hov-x,20px)] pt-4 pb-5 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0 xl:grid-cols-8">{Array.from({ length: 22 }, (_, i) => i + 1).map((n) => <button key={n} type="button" aria-pressed={d.card === n} aria-label={name({ n })} title={name({ n })} onClick={() => set({ card: n })} className={cn("w-[84px] shrink-0 snap-start rounded-[10px] transition-transform duration-300 lg:w-auto", d.card === n ? "-translate-y-2 ring-2 ring-[#C9A46A] ring-offset-4 ring-offset-bg" : "opacity-80 hover:-translate-y-1 hover:opacity-100")}><MiniCard c={{ n }} sizes="90px" alt={false} /></button>)}</div>
        </fieldset>
        <fieldset><legend className="font-display text-[clamp(1.7rem,3vw,2.3rem)] leading-tight">{t("chooseAmount")}</legend>
          <div className="mt-5 flex flex-wrap gap-2.5">{AMOUNTS.map((n) => <button key={n} type="button" aria-pressed={!own && d.value === n} onClick={() => { setOwn(false); set({ value: n }); }} className={cn("min-h-12 rounded-full border px-5 text-[16.5px] tabular-nums transition-colors", !own && d.value === n ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-hairline hover:border-[#C9A46A]")}>{money(n)}</button>)}<button type="button" aria-pressed={own} onClick={() => setOwn(true)} className={cn("min-h-12 rounded-full border px-5 text-[16.5px]", own ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-hairline hover:border-[#C9A46A]")}>{t("other")}</button></div>
          {own && <label className={cn(lab, "mt-4 max-w-52")}>{t("amount")}<input type="number" inputMode="numeric" min={50} max={10000} step={10} autoFocus value={d.value || ""} onChange={(e) => set({ value: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className={field} /></label>}
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={lab}>{t("to")}<input value={d.to} maxLength={80} onChange={(e) => set({ to: e.target.value })} className={field} /></label>
          <label className={lab}>{t("from")}<input value={d.from} maxLength={80} onChange={(e) => set({ from: e.target.value })} className={field} /></label>
          <label htmlFor={`${id}m`} className={cn(lab, "sm:col-span-2")}>{t("message")}<textarea id={`${id}m`} rows={4} maxLength={500} value={d.message} onChange={(e) => set({ message: e.target.value })} placeholder={t("messagePh")} className={cn(field, "h-auto py-3.5 leading-relaxed")} /></label>
        </div>
        <div>
          {user ? <button type="submit" disabled={!ok || st === "busy" || st === "sent"} className="min-h-14 rounded-full bg-[#C9A46A] px-9 text-[17px] text-[#1A0A14] disabled:opacity-50">{t("ask")}</button>
            : <Link href="/login?next=/gifts/voucher" onClick={() => { try { sessionStorage.setItem("hov.voucher", JSON.stringify(d)); } catch { /* storage blocked */ } }} className="inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-9 text-[17px] text-[#1A0A14]">{t("signIn")}</Link>}
          <p role="status" className="mt-4 max-w-xl text-[16px] leading-relaxed opacity-85">{st === "sent" ? t("sent") : st === "error" ? r("error") : st === "tooMany" ? r("tooMany") : t("how")}</p>
        </div>
        {rows.length > 0 && <section className="border-t border-hairline pt-7"><h2 className="font-display text-[1.8rem] leading-tight">{t("mine")}</h2><ul className="mt-3 divide-y divide-hairline">{rows.map((x) => <li key={x.id} className="py-4"><p className="flex flex-wrap items-baseline justify-between gap-x-5"><span className="text-[17px]">{x.title}</span><span className="text-[15px] text-gold">{r(`status.${x.status === "found" ? "offered" : x.status}` as "status.open")}</span></p>{x.reply && <p className="mt-2 text-[16.5px] leading-relaxed whitespace-pre-line">{x.reply}</p>}{x.status === "open" && <button type="button" onClick={() => void tb().delete().eq("id", x.id).then(load)} className="min-h-11 text-[15px] underline decoration-[#C9A46A] underline-offset-[6px]">{r("withdraw")}</button>}</li>)}</ul></section>}
      </form>
      <div className="min-w-0 lg:sticky lg:top-[calc(var(--hov-header-h,80px)+2rem)]"><VoucherTicket d={{ ...d, value: d.value || 0, note: t("preview") }} /></div>
    </div>
  );
}

/** What is under the ticket of who receives it. */
export function TicketActions({ state }: { state?: string | null }) {
  const g = useTranslations("GiftCard"), t = useTranslations("Voucher");
  return <div data-print-hide className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 text-[16.5px]">{state && <p className="w-full text-[17px]">{state}</p>}<Link href="/shop" className="inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-9 text-[#1A0A14]">{g("shop")}</Link><PrintButton /><Link href="/tarot" className="inline-flex min-h-12 items-center underline decoration-[#C9A46A] underline-offset-[6px]">{t("cards")}</Link></div>;
}
