"use client";
/** H8 (N102): a reading copied by hand on fine paper, in an envelope with a seal, sent by post. Off until the switch «handLetter» is turned on. */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useCallback, useEffect, useId, useState } from "react";
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature, useUiMedia } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { call, type Letter, why } from "@/lib/live-extra";
import type { Payment } from "@/lib/settings";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

const F = ["name", "street", "zip", "city", "country"] as const, AUTO = { name: "name", street: "street-address", zip: "postal-code", city: "address-level2", country: "country-name" } as const;
export function HandLetter({ id, payment, className }: { id: string; payment: Payment; className?: string }) {
  const t = useTranslations("HandLetter"), tc = useTranslations("Checkout.pay"), loc = useLocale(), fmt = useFormatter(), cur = useMoneyCurrency(), uid = useId(), on = useFeature("handLetter"), pic = useUiMedia("tile.handwritten"), [price, setPrice] = useState<{ on: boolean; pln: number; eur: number } | null>(null), [mine, setMine] = useState<Letter | null>(null), [open, setOpen] = useState(false), [a, setA] = useState<Record<string, string>>({}), [note, setNote] = useState(""), [ok, setOk] = useState(false), [st, setSt] = useState<"" | "going" | "consent" | "address" | "already" | "bad">("");
  const load = useCallback(async () => { const { data } = await supabaseBrowser().from("hand_letters" as never).select("*").eq("reading_id", id).neq("status", "cancelled").order("created_at", { ascending: false }).limit(1).maybeSingle(); setMine((data as unknown as Letter | null) ?? null); }, [id]);
  useEffect(() => { if (!on) return; void call<{ on: boolean; pln: number; eur: number }>("hand_letter_price").then((x) => setPrice(x.data)); void load(); }, [on, load]);
  if (!on || (!mine && !price?.on)) return null;
  const go = async () => { if (!ok) return setSt("consent"); if (!["name", "street", "city"].every((k) => (a[k] ?? "").trim().length > 1)) return setSt("address"); setSt("going"); track("reading.letter"); const { error } = await call("hand_letter_ask", { p_reading: id, p_address: a, p_note: note, p_lang: loc, p_currency: cur, p_consent: true }); if (error) return setSt(why(error, ["address", "already", "consent"] as const)); setSt(""); setOpen(false); void load(); };
  const money = (x: number, c: "PLN" | "EUR") => fmt.number(x, { style: "currency", currency: c, maximumFractionDigits: 0 }), field = "mt-1.5 block min-h-12 w-full rounded-[14px] border border-ink/25 bg-transparent px-4 text-[16.5px] outline-none focus:border-gold";
  return (
    <section className={cn("grid overflow-hidden rounded-[28px] border border-hairline bg-surface print:hidden sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]", className)}>
      <div className="relative min-h-44">{pic && <Image src={pic} alt="" fill sizes="(min-width:640px) 208px, 100vw" className="object-cover" />}</div>
      <div className="p-6 sm:p-8">
        <h2 className="font-display text-[1.8rem] leading-tight">{t(mine ? `st.${mine.status}` : "title")}</h2><p className="mt-2 text-[16.5px] leading-relaxed text-muted">{mine ? (mine.status === "sent" && mine.tracking ? t("track", { x: mine.tracking }) : t(`stx.${mine.status}`)) : t("lead")}</p>
        {mine?.status === "pending" && <dl className="mt-4 space-y-2 text-[16px]">{[[tc("amount"), money(mine.price, mine.currency)], [tc("reference"), `LIST-${mine.number}`], ...(payment.iban ? [[tc("transfer"), `${payment.iban} · ${payment.holder}`]] : [])].map(([k, v]) => <div key={k}><dt className="text-[15px] text-muted">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}</dl>}
        {!mine && price && <p className="mt-4 font-display text-[1.9rem] leading-none">{money(cur === "EUR" ? price.eur : price.pln, cur)}</p>}
        {open && !mine && <div className="hov-rise mt-6 grid gap-4 sm:grid-cols-2">{F.map((k) => <label key={k} className={cn("text-[15.5px]", (k === "name" || k === "street") && "sm:col-span-2")}>{t(`f.${k}`)}<input value={a[k] ?? ""} maxLength={120} autoComplete={AUTO[k]} onChange={(e) => { setA({ ...a, [k]: e.target.value }); setSt(""); }} className={field} /></label>)}<label className="text-[15.5px] sm:col-span-2">{t("note")}<textarea rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("notePh")} className={cn(field, "resize-none py-3 leading-relaxed")} /></label><label htmlFor={uid} className="flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed sm:col-span-2"><input id={uid} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setSt(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#8C6A3F]" />{t("consent")}</label></div>}
        {!mine && <div className="mt-6 flex flex-wrap items-center gap-4">{open ? <button type="button" disabled={st === "going"} onClick={() => void go()} className="inline-flex min-h-13 items-center gap-3 rounded-full bg-ink px-7 text-[16.5px] text-bg hover:bg-plum disabled:opacity-50">{t(st === "going" ? "going" : "go")}</button> : <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-12 items-center gap-3 rounded-full border border-ink/40 px-6 text-[16px] hover:border-gold"><Icon name="edit" className="h-4 w-4" />{t("open")}</button>}{open && <button type="button" onClick={() => setOpen(false)} className="min-h-12 text-[16px] underline underline-offset-4">{t("later")}</button>}</div>}
        {st && st !== "going" && <p role="alert" className="mt-3 text-[16px] text-red-700 dark:text-red-300">{t(`e.${st}`)}</p>}
      </div>
    </section>
  );
}
