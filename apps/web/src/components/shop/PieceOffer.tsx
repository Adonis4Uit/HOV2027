"use client";
/** H36 (N102): the client proposes a price for a piece; we accept, refuse or answer with ours. A price agreed becomes a code for her only. Before the database step the older form stays (MakeOffer). */
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { call, why } from "@/lib/live-extra";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { MakeOffer } from "./MakeOffer";

export type Offer = { id: string; product_id: string; user_id: string; price: number; currency: "PLN" | "EUR"; note: string | null; status: "open" | "counter" | "yes" | "no" | "dropped"; counter: number | null; words: string | null; code: string | null; until: string | null; created_at: string; answered_at: string | null };
type Rules = { on: boolean; min: number; days: number; per: number };
const E = ["low", "high", "already", "times", "gone", "late", "blocked"] as const;

export function PieceOffer({ id, slug, title, pln, eur, old }: { id: string; slug: string; title: string; pln: number; eur: number; /** The older form is on. */ old: boolean }) {
  const t = useTranslations("PieceOffer"), loc = useLocale(), cur = useMoneyCurrency(), { user } = useAuth(), price = cur === "EUR" ? eur : pln, [rules, setRules] = useState<Rules | null | undefined>(undefined), [mine, setMine] = useState<Offer | null>(null), [sum, setSum] = useState(0), [note, setNote] = useState(""), [again, setAgain] = useState(false), [st, setSt] = useState<"" | "going" | (typeof E)[number] | "bad">(""), [copied, setCopied] = useState(false);
  useEffect(() => { void call<Rules>("offer_rules").then((x) => setRules(x.data)); }, []);
  const load = useCallback(async () => { if (!user) return setMine(null); const { data } = await supabaseBrowser().from("piece_offers" as never).select("*").eq("product_id", id).eq("user_id", user.id).neq("status", "dropped").order("created_at", { ascending: false }).limit(1).maybeSingle(); setMine((data as unknown as Offer | null) ?? null); }, [user, id]);
  useEffect(() => { if (rules?.on) void load(); }, [rules, load]);
  if (rules === undefined) return null;
  if (!rules) return old ? <MakeOffer slug={slug} title={title} pln={pln} eur={eur} /> : null;
  if (!rules.on) return null;
  const money = (n: number, c = cur) => new Intl.NumberFormat(loc, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n), least = Math.ceil((price * rules.min) / 100), most = Math.max(least, Math.floor(price) - 1), v = Math.min(most, Math.max(least, sum || Math.round((least + most) / 2))), dead = mine?.until && Date.parse(mine.until) < Date.now(), over = mine && (mine.status === "no" || ((mine.status === "yes" || mine.status === "counter") && dead));
  const go = async () => { setSt("going"); track("offer"); const { error } = await call("offer_make", { p_product: id, p_price: v, p_currency: cur, p_note: note }); if (error) return setSt(why(error, E)); setSt(""); setNote(""); setAgain(false); void load(); }, act = async (d: "take" | "drop") => { if (!mine) return; setSt("going"); const { error } = await call("offer_do", { p_id: mine.id, p_do: d }); if (error) return setSt(why(error, E)); setSt(""); void load(); };
  const when = (x: string) => new Date(x).toLocaleString(loc, { weekday: "long", hour: "2-digit", minute: "2-digit" }), main = "inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-[16px] text-bg transition-colors hover:bg-plum disabled:opacity-50", link = "min-h-11 text-[16px] underline underline-offset-4", form = user && (!mine || (over && again));
  return (
    <details id="offer" open={!!mine && !over} className="group scroll-mt-32 border-t border-hairline">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[16px] [&::-webkit-details-marker]:hidden"><span>{t("title")}</span><span className="shrink-0 text-[15px] text-gold">{mine && !over ? t(`st.${mine.status as "open"}`) : <span className="inline-block transition-transform group-open:rotate-45">+</span>}</span></summary>
      <div className="pb-7">
        {!user && <p className="text-[16px] leading-relaxed">{t("signIn")} <Link href={`/login?next=/shop/${slug}`} className="underline underline-offset-4">{t("login")}</Link></p>}
        {user && mine && !form && <div className="hov-two-in space-y-3">
          <p className="font-display text-[1.6rem] leading-tight">{mine.status === "yes" && !dead ? t("yes", { p: money(mine.counter ?? mine.price, mine.currency) }) : mine.status === "counter" && !dead ? t("counter", { p: money(mine.counter!, mine.currency) }) : mine.status === "open" ? t("open", { p: money(mine.price, mine.currency) }) : t(dead ? "dead" : "no")}</p>
          {mine.words && <p className="border-l-2 border-gold pl-4 text-[16.5px] leading-relaxed italic">{mine.words}</p>}
          {mine.status === "open" && <p className="text-[16px] leading-relaxed text-muted">{t("wait")}</p>}
          {mine.status === "yes" && !dead && mine.code && <><button type="button" onClick={() => void navigator.clipboard.writeText(mine.code!).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2400); })} className="flex min-h-14 w-full items-center justify-between gap-4 rounded-[14px] border border-dashed border-gold px-5 text-left"><span className="font-mono text-[1.15rem] tracking-[.06em]">{mine.code}</span><span className="text-[15px] text-muted">{t(copied ? "copied" : "copy")}</span></button><p className="text-[16px] leading-relaxed text-muted">{t("yesX", { d: when(mine.until!) })}</p></>}
          {mine.status === "counter" && !dead && <><p className="text-[16px] leading-relaxed text-muted">{t("until", { d: when(mine.until!) })}</p><button type="button" disabled={st === "going"} onClick={() => void act("take")} className={main}>{t("take")}</button></>}
          {over ? <button type="button" onClick={() => setAgain(true)} className={link}>{t("again")}</button> : mine.status !== "yes" && <button type="button" disabled={st === "going"} onClick={() => void act("drop")} className={cn(link, "block")}>{t("drop")}</button>}
        </div>}
        {form && <div className="space-y-5">
          <p className="text-[16px] leading-relaxed text-muted">{t("lead", { d: rules.days })}</p>
          <div><p className="flex items-baseline justify-between gap-4"><span className="text-[16px]">{t("mine")}</span><output className="font-display text-[2rem] leading-none tabular-nums">{money(v)}</output></p><input type="range" min={least} max={most} value={v} aria-label={t("mine")} aria-valuetext={money(v)} onChange={(e) => { setSum(Number(e.target.value)); setSt(""); }} className="mt-3 h-11 w-full accent-[#8C6A3F]" /><p className="flex justify-between text-[15px] text-muted"><span>{money(least)}</span><span>{money(price)}</span></p></div>
          <label className="block text-[16px]">{t("note")}<textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 block w-full resize-none rounded-[14px] border border-hairline bg-transparent px-4 py-3 text-[16.5px] outline-none focus:border-gold" /></label>
          <button type="button" disabled={st === "going"} onClick={() => void go()} className={main}>{t(st === "going" ? "going" : "send")}</button>
        </div>}
        {st && st !== "going" && <p role="alert" className="mt-3 text-[16px]">{t(`e.${st}`)}</p>}
      </div>
    </details>
  );
}
