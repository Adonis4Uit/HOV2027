"use client";
// New idea 8 (22/12): a member proposes a price for a piece. It arrives in Admin › Venus Lab › Requests; the answer comes back here.
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Mine = { id: string; title: string; details: Record<string, string>; status: string; reply: string | null };

export function MakeOffer({ slug, title, pln, eur }: { slug: string; title: string; pln: number; eur: number }) {
  const currency = useMoneyCurrency(), price = currency === "EUR" ? eur : pln;
  const t = useTranslations("MakeOffer");
  const locale = useLocale();
  const { user } = useAuth();
  const [mine, setMine] = useState<Mine | null>(null);
  const [sum, setSum] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<"sent" | "low" | "many" | "error" | null>(null);
  const [busy, setBusy] = useState(false);
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  const load = useCallback(async () => {
    if (!user) return setMine(null);
    const { data } = await supabaseBrowser().from("house_requests" as never).select("id, title, details, status, reply").eq("user_id", user.id).eq("kind", "offer").contains("details" as never, { slug } as never).order("created_at", { ascending: false }).limit(1);
    setMine(((data as Mine[] | null) ?? [])[0] ?? null);
  }, [user, slug]);
  useEffect(() => { void load(); }, [load]);
  // Half the price is the least that makes sense: under it the form says so before sending.
  const least = Math.ceil(price * 0.5);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(sum.replace(",", ".")));
    if (!user || !Number.isFinite(n)) return;
    if (n < least || n >= price) return setMsg("low");
    setBusy(true);
    const { error } = await supabaseBrowser().from("house_requests" as never).insert({ user_id: user.id, kind: "offer", title: title.slice(0, 160), details: { offer: `${n} ${currency}`, price: `${Math.round(price)} ${currency}`, slug, ...(note.trim() ? { note: note.trim().slice(0, 300) } : {}) } } as never);
    setBusy(false);
    setMsg(error ? (error.message.includes("too_many") ? "many" : "error") : "sent");
    if (!error) { track("offer"); setSum(""); setNote(""); void load(); }
  };
  const withdraw = async () => { if (!mine) return; await supabaseBrowser().from("house_requests" as never).delete().eq("id", mine.id); setMsg(null); void load(); };
  const open = mine && ["open", "offered", "accepted", "found"].includes(mine.status);
  return (
    <details className="group border-t border-hairline">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[15px] [&::-webkit-details-marker]:hidden"><span>{t("title")}</span><span className="shrink-0 text-[14px] text-gold">{open ? t(`st.${mine.status}` as "st.open") : "+"}</span></summary>
      <div className="pb-6">
        {!user ? <p className="text-[15px] leading-relaxed">{t("signIn")} <Link href={`/login?next=/shop/${slug}`} className="underline underline-offset-4">{t("login")}</Link></p>
          : open ? (
            <div className="text-[15px] leading-relaxed">
              <p>{t("yours", { sum: mine.details.offer ?? "" })}</p>
              {mine.reply && <p className="mt-3 border-l border-gold pl-4">{mine.reply}</p>}
              {mine.status === "open" && <button type="button" onClick={() => void withdraw()} className="mt-3 min-h-11 text-[14px] text-muted underline underline-offset-4">{t("withdraw")}</button>}
            </div>
          ) : (
            <form onSubmit={send} className="grid gap-4">
              <p className="text-[15px] leading-relaxed text-muted">{t("lead", { least: money(least) })}</p>
              {mine?.reply && <p className="border-l border-gold pl-4 text-[15px]">{mine.reply}</p>}
              <label className="block"><span className="text-sm text-muted">{t("sum", { currency })}</span><input value={sum} onChange={(e) => { setSum(e.target.value.replace(/[^\d.,]/g, "")); setMsg(null); }} inputMode="decimal" required maxLength={8} className="h-12 w-full border-b border-ink bg-transparent font-mono text-lg focus:outline-none" /></label>
              <label className="block"><span className="text-sm text-muted">{t("note")}</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="h-12 w-full border-b border-hairline bg-transparent text-[16px] focus:border-ink focus:outline-none" /></label>
              <button type="submit" disabled={busy || !sum} className="min-h-12 justify-self-start rounded-full border border-ink px-7 text-[14px] transition-colors hover:bg-ink hover:text-bg disabled:opacity-50">{t("send")}</button>
            </form>
          )}
        {msg && <p role="status" className="mt-3 text-[14px]">{t(`msg.${msg}`, { least: money(least) })}</p>}
      </div>
    </details>
  );
}
