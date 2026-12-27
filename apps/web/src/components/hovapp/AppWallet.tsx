"use client";
import { EmergencyNote, useClosed } from "@/components/ui/EmergencyNote";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { pointReason } from "@/lib/points-reason";
import { useToast } from "@/components/ui/Notices";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SimCheckout, type SimMethod, type SimOutcome, type SimResult } from "@/components/sim/SimCheckout";
import { type Currency } from "@/lib/money";
import { useCurrency } from "./useCurrency";
import { reloadSimulation, useAppAccount, type AppEntry, type AppOrder } from "./useAppAccount";

type PriceSet = { monthly: string; yearly: string; num: { monthly: number; yearly: number }; packs: { credits: number; price: string; amount: number }[] };
export type WalletPlans = { /** Reports included every month in Premium. */ reportsPerMonth?: number; monthly: string; yearly: string; num?: { monthly: number; yearly: number }; packs: { credits: number; price: string; pln?: number }[]; /** The same prices in euro (set by hand or from the rate). */ eur?: PriceSet; /** Outside Poland the app starts in euro. */ geo?: boolean; payments: boolean; welcome: number; premiumCredits: number; costs: Record<string, number> };
export type PayInfo = { iban: string; holder: string; blik: string; note: string };
type Pick = { kind: AppOrder["kind"]; pack?: number; label: string; price: string; amount?: number; currency: Currency };

/** HOV app › Me: credits, Premium, buying them (transfer or BLIK, confirmed by the House) and the history. */
export function AppWallet({ plans, pay }: { plans: WalletPlans; pay: PayInfo }) {
  const t = useTranslations("HovApp.me");
  const w = useTranslations("HovApp.wallet");
  const locale = useLocale();
  const { user } = useAuth();
  const { unlimited, account, realPremium: premium, vip, sim, tester, loading, refresh } = useAppAccount();
  const canBuy = plans.payments || tester || !!sim;
  // Simulated checkout: a test profile (admin) or a test account pays with play money, step by step.
  const [simPay, setSimPay] = useState<{ title: string; amount: number; currency: Currency; run: (m: SimMethod, o: SimOutcome) => Promise<SimResult>; order?: number } | null>(null);
  /** Outcome of the simulated payment that is open (a test order closed without paying is cancelled, not left waiting). */
  const simOut = useRef<string>("");
  const toast = useToast();
  // Prices are set in PLN; outside Poland the app shows euro until the member chooses (same choice as on the site).
  const [cur, pickCur] = useCurrency(plans.geo !== false, !!plans.eur);
  const P: PriceSet = cur === "EUR" && plans.eur ? plans.eur : { monthly: plans.monthly, yearly: plans.yearly, num: plans.num ?? { monthly: 0, yearly: 0 }, packs: plans.packs.map((p) => ({ credits: p.credits, price: p.price, amount: p.pln ?? 0 })) };
  const [playPln, setPlayPln] = useState<number | null>(null);
  const [playEur, setPlayEur] = useState<number | null>(null);
  const [orders, setOrders] = useState<AppOrder[]>([]);
  const [ledger, setLedger] = useState<AppEntry[]>([]);
  const [pick, setPick] = useState<Pick | null>(null);
  const [method, setMethod] = useState<"transfer" | "blik">("transfer");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(""), closed = useClosed("pay");
  const [show, setShow] = useState<AppOrder | null>(null);
  const [copied, setCopied] = useState("");
  const date = (s: string) => new Date(s).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

  const load = useCallback(async () => {
    if (!user) return;
    const sb = supabaseBrowser();
    if (sim) {
      const { data } = await sb.from("app_persona_ledger").select("id, delta, balance, reason, ref, created_at, amount_pln, method, outcome").eq("persona_id", sim.id).order("created_at", { ascending: false }).limit(12);
      setOrders([]);
      setLedger(((data ?? []) as (AppEntry & { outcome: string | null })[]).map((e) => ({ ...e, reason: e.reason === "pay" ? (String(e.ref).startsWith("credits") ? "order" : "premium") : e.reason === "adjust" || e.reason === "reset" ? "grant" : e.reason === "unlock" ? "unlock" : "other" })));
      return;
    }
    if (tester) {
      const { data: w } = await sb.from("test_wallets").select("pln, eur").maybeSingle();
      setPlayPln(w ? Number(w.pln) : 0);
      setPlayEur(w ? Number(w.eur) : 0);
    }
    const [o, l] = await Promise.all([
      sb.from("app_orders").select("id, kind, credits, amount_pln, amount, currency, method, status, created_at, is_test").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
      sb.from("app_ledger").select("id, delta, balance, reason, ref, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
    ]);
    setOrders((o.data ?? []) as AppOrder[]);
    setLedger((l.data ?? []) as AppEntry[]);
  }, [user, sim, tester]);
  useEffect(() => {
    if (account) void load();
  }, [account, load]);

  const priceOf = (p: Pick) => p.amount ?? 0;
  const order = async (given?: Pick) => {
    const pk = given ?? pick;
    if (!pk) return;
    if (sim) {
      const p = pk;
      setPick(null);
      simOut.current = "";
      setSimPay({
        title: p.label, amount: priceOf(p), currency: p.currency,
        run: async (m, o) => {
          const { data, error } = await supabaseBrowser().rpc("app_persona_pay", { p_persona: sim.id, p_kind: p.kind, p_credits: p.pack ?? 0, p_method: m, p_outcome: o, p_currency: p.currency });
          reloadSimulation();
          void load();
          return error || !data ? { ok: false, outcome: "error" } : (data as SimResult);
        },
      });
      return;
    }
    setBusy(true);
    setErr("");
    const { data, error } = await supabaseBrowser().rpc("app_order", { p_kind: pk.kind, p_pack: pk.pack ?? null, p_method: given ? "transfer" : method, p_currency: pk.currency });
    setBusy(false);
    if (error || !data) {
      const msg = error?.message.includes("too_many") ? w("tooMany") : closed || w("error");
      if (given) return toast(msg);
      return setErr(msg);
    }
    setPick(null);
    const made = data as AppOrder & { is_test?: boolean };
    if (made.is_test && made.status === "pending") payTest(made);
    else setShow(made);
    void load();
    void refresh();
  };
  const payTest = (o: AppOrder) => {
    setShow(null);
    simOut.current = "";
    setSimPay({
      order: o.id,
      title: kindLabel(o), amount: Number(o.amount ?? o.amount_pln), currency: o.currency === "EUR" ? "EUR" : "PLN",
      run: async (m, out) => {
        const { data, error } = await supabaseBrowser().rpc("test_pay_app", { p_order: o.id, p_method: m, p_outcome: out });
        void load();
        void refresh();
        return error || !data ? { ok: false, outcome: "error" } : (data as SimResult);
      },
    });
  };
  const cancel = async (id: number) => {
    await supabaseBrowser().rpc("app_order_cancel", { p_id: id });
    setShow(null);
    void load();
  };
  const toggleSync = async () => {
    if (!account) return;
    await supabaseBrowser().rpc("app_update_profile", { p_sync: !account.sync_site });
    void refresh();
  };
  const copy = (v: string) => {
    void navigator.clipboard?.writeText(v).then(() => {
      setCopied(v);
      setTimeout(() => setCopied(""), 1600);
    });
  };
  const choose = (p: Pick) => {
    if (!canBuy) return;
    setErr("");
    if (p.currency === "EUR") setMethod("transfer"); // BLIK works in złoty only
    // Test accounts and simulated profiles: straight to the simulated payment, step by step like a real one.
    if (user && (tester || sim)) return void order(p);
    setPick(p);
  };
  const kindLabel = (o: AppOrder) => (o.kind === "credits" ? `${o.credits} ${t("credits")}` : `Premium · ${t(`plan.${o.kind === "premium_yearly" ? "yearly" : "monthly"}`)}`);
  const line = (k: string, v: string) =>
    v ? (
      <button type="button" onClick={() => copy(v)} className="flex w-full items-center justify-between gap-4 border-b border-white/10 py-3 text-left last:border-0">
        <span className="text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/55 uppercase">{k}</span>
        <span className="min-w-0 truncate font-mono text-sm">{copied === v ? w("copied") : v}</span>
      </button>
    ) : null;
  const sheet = "fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center";
  const panel = "w-full max-w-md animate-[hov-rise_.35s_ease_backwards] rounded-[1.75rem] border border-[color:var(--app-gold)]/40 bg-[#160a17] p-6 text-[color:var(--app-ink)]";

  return (
    <>
      <EmergencyNote k="pay" app className="mb-4" />
      {/* The balance */}
      <section className="rounded-[2rem] border border-[color:var(--app-gold)]/35 bg-[linear-gradient(150deg,rgba(201,164,106,.16),rgb(var(--app-deep)/.6))] p-6">
        <p className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{w("kicker")}{tester && <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 tracking-[0.16em] text-emerald-200">{w("testBadge")}</span>}{vip && <span className="rounded-full bg-[color:var(--app-gold)]/25 px-2.5 py-1 tracking-[0.16em] text-[color:var(--app-glow)]">{w("vipBadge")}</span>}{sim && <span className="rounded-full bg-sky-400/20 px-2.5 py-1 tracking-[0.16em] text-sky-100">{w("simBadge")}</span>}</p>
        {user ? (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-black/25 p-4">
                <p className="font-display text-4xl text-[color:var(--app-glow)] tabular-nums">{loading || !account ? "·" : unlimited ? "∞" : account.credits}</p>
                <p className="mt-1 text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/55 uppercase">{t("credits")}</p>
              </div>
              <div className="rounded-2xl bg-black/25 p-4">
                <p className="font-display text-2xl leading-[2.5rem]">{premium ? "Premium ✦" : w("free")}</p>
                <p className="mt-1 text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/55 uppercase">{premium && account?.premium_until ? w("until", { date: date(account.premium_until) }) : w("plan")}</p>
              </div>
            </div>
            {tester && <p className="mt-4 rounded-2xl bg-emerald-400/10 px-4 py-3 text-xs leading-relaxed text-emerald-100">{w("testText")}{playPln !== null ? ` ${w("playMoney", { n: playPln.toFixed(2) })}` : ""}</p>}
            {vip && <p className="mt-4 rounded-2xl bg-[color:var(--app-gold)]/10 px-4 py-3 text-xs leading-relaxed text-[color:var(--app-glow)]">{w("vipText")}</p>}
            {sim && <p className="mt-4 rounded-2xl bg-sky-400/10 px-4 py-3 text-xs leading-relaxed text-sky-100">{w("simText", { name: sim.name })}</p>}
            <p className="mt-4 text-xs leading-relaxed text-[color:var(--app-ink)]/60">{w("costs", { selfscan: plans.costs.selfscan ?? 0, matrix: plans.costs.matrix ?? 0, compat: plans.costs.compat ?? 0, tarot: plans.costs.tarot ?? 0 })}</p>
            {account && (
              <label className="mt-4 flex cursor-pointer items-center justify-between gap-4 border-t border-white/10 pt-4">
                <span>
                  <span className="block text-sm">{w("sync")}</span>
                  <span className="block text-xs text-[color:var(--app-ink)]/55">{w("syncHelp")}</span>
                </span>
                <button type="button" role="switch" aria-checked={account.sync_site} onClick={() => void toggleSync()} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", account.sync_site ? "bg-[color:var(--app-gold)]" : "bg-white/20")}>
                  <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", account.sync_site ? "left-[22px]" : "left-0.5")} />
                </button>
              </label>
            )}
          </>
        ) : (
          <>
            <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{w("guest", { n: plans.welcome })}</p>
            <Link href={`/hovapp/login?mode=register&next=${encodeURIComponent("/hovapp/me")}`} className="mt-4 inline-flex h-11 items-center rounded-full bg-[color:var(--app-ink)] px-6 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("join")}</Link>
          </>
        )}
      </section>

      {/* Premium */}
      <section id="premium" className="scroll-mt-24">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("premiumKicker")}</p>
          {plans.eur && (
            <div role="group" aria-label={w("currency")} className="flex shrink-0 rounded-full border border-white/15 p-0.5 font-mono text-[11px]">
              {(["PLN", "EUR"] as const).map((c) => (
                <button key={c} type="button" aria-pressed={cur === c} onClick={() => pickCur(c)} className={cn("h-7 min-w-11 rounded-full px-2.5 transition-colors", cur === c ? "bg-[color:var(--app-ink)] text-[#0C0B0D]" : "text-[color:var(--app-ink)]/60 hover:text-[color:var(--app-ink)]")}>{c === "EUR" ? "€ EUR" : "zł PLN"}</button>
              ))}
            </div>
          )}
        </div>
        <h2 className="mt-2 font-display text-3xl">{t("premiumTitle")}</h2>
        <ul className="mt-4 space-y-2 text-sm text-[color:var(--app-ink)]/80">
          {(t.raw("premiumPerks") as string[]).map((p) => <li key={p} className="flex gap-3"><span className="text-[color:var(--app-glow)]">✦</span>{p}</li>)}
          {(plans.reportsPerMonth ?? 0) > 0 && <li className="flex gap-3"><span className="text-[color:var(--app-glow)]">✦</span><Link href="/hovapp/reports" className="underline-offset-4 hover:underline">{w("reports", { n: plans.reportsPerMonth! })}</Link></li>}
          {plans.premiumCredits > 0 && <li className="flex gap-3"><span className="text-[color:var(--app-glow)]">✦</span>{w("bonus", { n: plans.premiumCredits })}</li>}
        </ul>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {([["monthly", P.monthly, "premium_monthly"], ["yearly", P.yearly, "premium_yearly"]] as const).map(([k, price, kind], i) => (
            <div key={k} className={cn("relative rounded-3xl border p-5", i ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/10" : "border-white/15 bg-white/[0.03]")}>
              {i === 1 && <span className="absolute -top-2.5 right-4 rounded-full bg-[color:var(--app-gold)] px-2.5 py-0.5 text-[11px] tracking-[0.09em] text-[#1A0410] uppercase">{t("best")}</span>}
              <p className="text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/60 uppercase">{t(`plan.${k}`)}</p>
              <p className="mt-2 font-display text-3xl">{price}</p>
              <button type="button" disabled={!canBuy} onClick={() => choose({ kind, label: `Premium · ${t(`plan.${k}`)}`, price, amount: P.num[k], currency: cur })} className="mt-4 h-11 w-full rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[11px] font-medium tracking-[0.16em] text-[#1A0410] uppercase disabled:opacity-40">{t("choose")}</button>
            </div>
          ))}
        </div>
        {!canBuy && <p className="mt-3 text-xs text-[color:var(--app-ink)]/50">{t("paymentsSoon")}</p>}
      </section>

      {/* Credits */}
      {P.packs.length > 0 && <section>
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("creditsKicker")}</p>
        <h2 className="mt-2 font-display text-3xl">{t("creditsTitle")}</h2>
        <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("creditsLead")}</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {P.packs.map((p) => (
            <button key={p.credits} type="button" disabled={!canBuy} onClick={() => choose({ kind: "credits", pack: p.credits, label: `${p.credits} ${t("credits")}`, price: p.price, amount: p.amount, currency: cur })} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center transition-colors enabled:hover:border-[color:var(--app-gold)]/70 disabled:cursor-default">
              <p className="font-display text-3xl text-[color:var(--app-glow)]">{p.credits}</p>
              <p className="text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/50 uppercase">{t("credits")}</p>
              <p className="mt-2 text-sm">{p.price}</p>
            </button>
          ))}
        </div>
      </section>}

      {/* Orders and movements */}
      {user && (orders.length > 0 || ledger.length > 0) && (
        <section className="grid gap-6 sm:grid-cols-2">
          {orders.length > 0 && (
            <div>
              <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{w("orders")}</p>
              <ul className="mt-3 space-y-2">
                {orders.map((o) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => setShow(o)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left">
                      <span className="min-w-0">
                        <span className="block truncate text-sm">#{o.id} · {kindLabel(o)}</span>
                        <span className="block text-[11px] text-[color:var(--app-ink)]/50">{date(o.created_at)}</span>
                      </span>
                      <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] tracking-[0.09em] uppercase", o.status === "paid" ? "bg-emerald-400/15 text-emerald-200" : o.status === "pending" ? "bg-[color:var(--app-gold)]/20 text-[color:var(--app-glow)]" : "bg-white/10 text-[color:var(--app-ink)]/50")}>{w(`status.${o.status}`)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ledger.length > 0 && (
            <div>
              <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{w("history")}</p>
              <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03] px-4">
                {ledger.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0 truncate">{w(pointReason(e.reason))}<span className="ml-2 text-[11px] text-[color:var(--app-ink)]/45">{date(e.created_at)}</span></span>
                    <span className={cn("shrink-0 font-mono tabular-nums", e.delta < 0 ? "text-[color:var(--app-ink)]/70" : "text-[color:var(--app-glow)]")}>{e.delta > 0 ? "+" : ""}{e.delta}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Choosing how to pay */}
      {pick && (
        <div className={sheet} onClick={() => setPick(null)}>
          <div className={panel} onClick={(e) => e.stopPropagation()}>
            <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{w("buy")}</p>
            <p className="mt-2 font-display text-3xl">{pick.label}</p>
            <p className="mt-1 font-mono text-lg text-[color:var(--app-glow)]">{pick.price}</p>
            {user ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {(pick.currency === "EUR" ? (["transfer"] as const) : (["transfer", "blik"] as const)).map((m) => (
                    <button key={m} type="button" onClick={() => setMethod(m)} aria-pressed={method === m} className={cn("h-12 rounded-xl border text-[11px] tracking-[0.16em] uppercase", method === m ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]" : "border-white/15")}>{w(`method.${m}`)}</button>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-[color:var(--app-ink)]/60">{w(tester ? "howTest" : "how")}</p>
                {err && <p className="mt-3 text-sm text-red-300">{err}</p>}
                <button type="button" disabled={busy} onClick={() => void order()} className="mt-5 h-12 w-full rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[11px] font-medium tracking-[0.18em] text-[#1A0410] uppercase disabled:opacity-50">{busy ? "…" : w("confirm")}</button>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm text-[color:var(--app-ink)]/70">{w("needAccount")}</p>
                <Link href={`/hovapp/login?mode=login&next=${encodeURIComponent("/hovapp/me")}`} className="mt-5 flex h-12 items-center justify-center rounded-xl bg-[color:var(--app-ink)] text-[11px] tracking-[0.18em] text-[#0C0B0D] uppercase">{t("signIn")}</Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* An order: how to pay it */}
      {show && (
        <div className={sheet} onClick={() => setShow(null)}>
          <div className={panel} onClick={(e) => e.stopPropagation()}>
            <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{w("order")} #{show.id} · {w(`status.${show.status}`)}</p>
            <p className="mt-2 font-display text-3xl">{kindLabel(show)}</p>
            {show.status === "pending" ? (
              <>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{w(show.method === "blik" ? "payBlik" : "payTransfer")}</p>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 px-4">
                  {line(w("amount"), `${Number(show.amount ?? show.amount_pln).toFixed(2)} ${show.currency === "EUR" ? "EUR" : "PLN"}`)}
                  {show.method === "blik" ? line("BLIK", pay.blik) : <>{line(w("holder"), pay.holder)}{line("IBAN", pay.iban)}</>}
                  {line(w("title"), `HOV APP ${show.id}`)}
                </div>
                {!(show.method === "blik" ? pay.blik : pay.iban) && <p className="mt-3 text-xs text-[color:var(--app-glow)]/80">{w("detailsSoon")}</p>}
                {pay.note && <p className="mt-3 text-xs text-[color:var(--app-ink)]/55">{pay.note}</p>}
                <p className="mt-3 text-xs text-[color:var(--app-ink)]/55">{w("after")}</p>
                {show.is_test && <button type="button" onClick={() => payTest(show)} className="mt-4 h-12 w-full rounded-xl bg-emerald-400/20 text-[11px] tracking-[0.16em] text-emerald-100 uppercase">{w("payTest")}</button>}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => void cancel(show.id)} className="h-11 rounded-xl border border-white/15 text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/70 uppercase">{w("cancel")}</button>
                  <button type="button" onClick={() => setShow(null)} className="h-11 rounded-xl bg-[color:var(--app-ink)] text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{w("close")}</button>
                </div>
              </>
            ) : (
              <button type="button" onClick={() => setShow(null)} className="mt-6 h-11 w-full rounded-xl bg-[color:var(--app-ink)] text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{w("close")}</button>
            )}
          </div>
        </div>
      )}
      {simPay && (
        <SimCheckout
          title={simPay.title} amount={simPay.amount} currency={simPay.currency}
          balance={sim ? { pln: Number(sim.pln ?? 0), eur: Number(sim.eur ?? 0) } : playPln !== null ? { pln: playPln, eur: playEur ?? 0 } : null}
          onPay={simPay.run}
          onDone={(r) => { simOut.current = r.ok ? "paid" : r.outcome; }}
          onClose={() => {
            const id = simPay.order;
            setSimPay(null);
            // Closed without paying (or refused): the test order is cancelled, so nothing stays «waiting».
            if (id && simOut.current !== "paid" && simOut.current !== "pending") void cancel(id);
          }}
        />
      )}
    </>
  );
}
