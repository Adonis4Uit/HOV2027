"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Hourglass } from "@/components/extras/Hourglass";
import { Countdown } from "@/components/home/Countdown";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type State = { status: string; start: number; step: number; currency: "PLN" | "EUR"; starts: string; ends: string; top: number | null; bids: number; bidders: number; mine: number | null; leading: boolean; won: boolean; win: number | null };

/** The live room of a flash auction: price, countdown, your bid. Members only for bidding. */
export function AuctionRoom({ id }: { id: string }) {
  const t = useTranslations("Extras.auction");
  const locale = useLocale();
  const { user } = useAuth();
  const [s, setS] = useState<State | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const money = (n: number | null | undefined, cur = s?.currency ?? "PLN") => (n == null ? "—" : new Intl.NumberFormat(locale, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n));
  const load = useCallback(() => supabaseBrowser().rpc("auction_state", { p_id: id }).then(({ data }) => data && setS(data as State)), [id]);
  useEffect(() => {
    void load();
    const i = setInterval(load, 4000);
    return () => clearInterval(i);
  }, [load, user]);
  const min = s ? (s.top == null ? s.start : s.top + s.step) : 0;
  useEffect(() => {
    if (s && (!amount || Number(amount) < min)) setAmount(String(min));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min]);
  if (!s) return <div className="h-48 animate-pulse rounded-3xl bg-ink/5" />;
  const now = Date.now();
  const notYet = new Date(s.starts).getTime() > now;
  const live = s.status === "live" && !notYet;
  const ended = s.status === "ended" || s.status === "cancelled";

  const bid = async () => {
    setBusy(true);
    setMsg(null);
    const { data, error } = await supabaseBrowser().rpc("auction_bid", { p_id: id, p_amount: Number(amount) });
    setBusy(false);
    const r = (data ?? {}) as { ok?: boolean; error?: string; min?: number };
    if (error || !r.ok) return setMsg({ ok: false, text: t(`err.${(["low", "leading", "closed", "not_started", "auth", "blocked"] as const).find((x) => x === r.error) ?? "generic"}`, { min: money(r.min) }) });
    track("auction");
    setMsg({ ok: true, text: t("placed") });
    void load();
  };

  return (
    <div className="rounded-3xl border border-hairline p-6 md:p-8">
      {!ended && !notYet && <Hourglass from={s.starts} to={s.ends} className="mx-auto mb-4 h-52 w-36" />}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-muted uppercase">{s.top == null ? t("startPrice") : t("topBid")}</p>
          <p className="mt-1 font-mono text-4xl">{money(s.top ?? s.start)}</p>
          <p className="mt-2 text-xs text-muted">{t("bids", { n: s.bids, people: s.bidders })}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] tracking-[0.24em] text-muted uppercase">{notYet ? t("startsIn") : ended ? t("ended") : t("endsIn")}</p>
          {!ended && <Countdown to={notYet ? s.starts : s.ends} units={{ d: "d", h: "h", m: "m", s: "s" }} className="mt-1 font-mono text-2xl" />}
        </div>
      </div>

      {s.mine != null && !ended && (
        <p className={cn("mt-5 flex items-center gap-2 rounded-full px-4 py-2 text-[12px]", s.leading ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-plum/10 text-plum dark:text-gold")}>
          <Icon name={s.leading ? "check" : "star"} className="h-4 w-4" /> {s.leading ? t("leading", { amount: money(s.mine) }) : t("outbid", { amount: money(s.mine) })}
        </p>
      )}
      {ended && (
        <p className={cn("mt-5 rounded-2xl p-4 text-sm", s.won ? "bg-gold/15" : "bg-ink/5")}>
          {s.won ? t("won", { amount: money(s.win) }) : s.win != null ? t("closedAt", { amount: money(s.win) }) : t("noBids")}
          {s.won && <Link href="/account/messages" className="ml-2 underline underline-offset-4">{t("contact")}</Link>}
        </p>
      )}

      {live && (
        user ? (
          <form className="mt-6 flex flex-col gap-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void bid(); }}>
            <label className="min-w-0 flex-1">
              <span className="sr-only">{t("yourBid")}</span>
              <NumInput type="number" inputMode="decimal" min={min} step={s.step} value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 w-full rounded-full border border-hairline bg-transparent px-5 font-mono text-lg focus:border-gold focus:outline-none" />
            </label>
            <button type="submit" disabled={busy || Number(amount) < min} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-50">
              <Icon name="star" className="h-4 w-4" /> {busy ? "…" : t("bid", { amount: money(Number(amount) || min) })}
            </button>
          </form>
        ) : (
          <Link href={`/login?next=${encodeURIComponent(`/${locale}/auctions/${id}`)}`} className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase">
            <Icon name="lock" className="h-4 w-4" /> {t("membersOnly")}
          </Link>
        )
      )}
      {live && <p className="mt-3 text-xs text-muted">{t("rules", { step: money(s.step) })}</p>}
      {msg && <p role="status" className={cn("mt-3 text-sm", msg.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-600")}>{msg.text}</p>}
    </div>
  );
}
