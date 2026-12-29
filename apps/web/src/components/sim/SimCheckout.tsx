"use client";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * A simulated payment, step by step like a real one: method → the bank or card screen → confirmation
 * (3-D Secure / bank app) → processing → result. Used by test profiles of the app and test accounts of the site.
 * Nothing real is charged: the caller decides what "pay" does (play-money wallet, persona credits).
 */
export type SimMethod = "card" | "blik" | "p24" | "gpay" | "apple" | "transfer";
export type SimOutcome = "success" | "declined" | "pending";
export type SimResult = { ok: boolean; outcome: string; balance?: number; currency?: string };
const METHODS: SimMethod[] = ["card", "blik", "p24", "gpay", "apple", "transfer"];
const BANKS = ["PKO BP", "mBank", "Pekao", "ING", "Santander", "Millennium"];
/** The app's colours live on its root ([data-app-skin]); the sheet is drawn on <body>, so it takes them along. */
const APP_VARS: [string, string][] = [["--app-panel", "#140D1A"], ["--app-ink", "#EDE6DA"], ["--app-gold", "#C9A46A"], ["--app-glow", "#FFE2A8"], ["--app-btn1", "#E3C27E"], ["--app-btn2", "#B98A3E"]];
function appVars(): CSSProperties {
  const root = document.querySelector<HTMLElement>("[data-app-skin]");
  const cs = root ? getComputedStyle(root) : null;
  return { ...Object.fromEntries(APP_VARS.map(([n, d]) => [n, cs?.getPropertyValue(n).trim() || d])), fontFamily: cs?.fontFamily || undefined } as CSSProperties;
}

export function SimCheckout({
  title, amount, currency, balance, tone = "app", onPay, onClose, onDone,
}: {
  title: string; amount: number; currency: "PLN" | "EUR"; balance?: { pln: number; eur: number } | number | null;
  tone?: "app" | "site"; onPay: (method: SimMethod, outcome: SimOutcome) => Promise<SimResult>; onClose: () => void; onDone?: (r: SimResult) => void;
}) {
  const t = useTranslations("SimPay");
  const locale = useLocale();
  const money = (n: number, c = currency) => new Intl.NumberFormat(locale, { style: "currency", currency: c }).format(n);
  const [step, setStep] = useState<"method" | "gate" | "confirm" | "work" | "done">("method");
  const [method, setMethod] = useState<SimMethod>("card");
  const [bank, setBank] = useState(BANKS[0]!);
  const [code, setCode] = useState("");
  const [res, setRes] = useState<SimResult | null>(null);
  const [phase, setPhase] = useState(0);
  const app = tone === "app";

  useEffect(() => {
    if (step !== "work") return;
    const id = setInterval(() => setPhase((p) => Math.min(3, p + 1)), 650);
    return () => clearInterval(id);
  }, [step]);

  const finish = async (o: SimOutcome) => {
    setStep("work");
    setPhase(0);
    const [r] = await Promise.all([onPay(method, o).catch(() => ({ ok: false, outcome: "error" }) as SimResult), new Promise((ok) => setTimeout(ok, 2200))]);
    setRes(r);
    setStep("done");
    onDone?.(r);
  };

  const shell = app
    ? "max-h-[92svh] w-full max-w-md animate-[hov-rise_.35s_ease_backwards] overflow-y-auto rounded-[1.75rem] border border-[color:var(--app-gold)]/40 bg-[color:var(--app-panel)] p-6 text-[color:var(--app-ink)] shadow-2xl"
    : "max-h-[92svh] w-full max-w-md animate-[hov-rise_.35s_ease_backwards] overflow-y-auto border border-hairline bg-bg p-6 text-ink shadow-2xl";
  const muted = app ? "text-[color:var(--app-ink)]/60" : "text-muted";
  const choice = (on: boolean) => cn("flex min-h-12 items-center justify-center rounded-xl border px-3 text-center text-[11px] leading-tight tracking-[0.12em] uppercase transition", on ? (app ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]" : "border-gold bg-gold/10") : app ? "border-white/15" : "border-hairline");
  const main = app
    ? "mt-5 h-12 w-full rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[11px] font-medium tracking-[0.2em] text-[#1A0410] uppercase disabled:opacity-50"
    : "mt-5 flex h-12 w-full items-center justify-center bg-ink text-[11px] tracking-[0.22em] text-bg uppercase disabled:opacity-50";
  const ghost = app ? "h-11 rounded-xl border border-white/15 text-[11px] tracking-[0.14em] uppercase" : "h-11 border border-hairline text-[11px] tracking-[0.14em] uppercase";
  const field = app ? "mt-1 h-11 w-full rounded-xl border border-white/15 bg-black/30 px-3 font-mono text-sm" : "mt-1 h-11 w-full border border-hairline bg-transparent px-3 font-mono text-sm";
  const bal = typeof balance === "number" ? money(balance) : balance ? `${money(balance.pln, "PLN")} · ${money(balance.eur, "EUR")}` : null;

  // Rendered on <body>: a transformed ancestor (an enter animation, a glass card) would otherwise trap a fixed sheet off-screen.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center" style={app ? appVars() : undefined} onClick={() => step !== "work" && onClose()}>
      <div className={shell} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("title")}>
        <div className="flex items-center justify-between gap-3">
          <p className={cn("text-[11px] tracking-[0.22em] uppercase", app ? "text-[color:var(--app-gold)]" : "text-gold")}>{t("kicker")}</p>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] tracking-[0.09em] text-emerald-500 uppercase">{t("badge")}</span>
        </div>
        <p className="mt-2 font-display text-2xl leading-tight">{title}</p>
        <p className={cn("mt-1 font-mono text-lg", app && "text-[color:var(--app-glow)]")}>{money(amount)}</p>
        {bal && <p className={cn("mt-1 text-xs", muted)}>{t("balance")}: <span className="font-mono">{bal}</span></p>}

        {step === "method" && (
          <>
            <p className={cn("mt-4 text-xs leading-relaxed", muted)}>{t("intro")}</p>
            <p className={cn("mt-5 text-[11px] tracking-[0.18em] uppercase", muted)}>{t("how")}</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {METHODS.map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={choice(method === m)}>{t(`m.${m}`)}</button>)}
            </div>
            <button type="button" className={main} onClick={() => setStep(method === "gpay" || method === "apple" ? "confirm" : "gate")}>{t("next")}</button>
          </>
        )}

        {step === "gate" && (
          <div className="mt-5 space-y-3">
            <p className={cn("text-[11px] tracking-[0.18em] uppercase", muted)}>{t(`gate.${method}`)}</p>
            {method === "card" && (
              <>
                <label className="block text-xs">{t("cardNumber")}<input readOnly value="4242 4242 4242 4242" className={field} /></label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs">{t("expiry")}<input readOnly value="12/30" className={field} /></label>
                  <label className="block text-xs">CVC<input readOnly value="123" className={field} /></label>
                </div>
              </>
            )}
            {method === "blik" && (
              <label className="block text-xs">{t("blikCode")}<input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" className={cn(field, "text-center text-2xl tracking-[0.4em]")} /></label>
            )}
            {method === "p24" && (
              <div className="grid grid-cols-2 gap-2">{BANKS.map((b) => <button key={b} type="button" aria-pressed={bank === b} onClick={() => setBank(b)} className={choice(bank === b)}>{b}</button>)}</div>
            )}
            {method === "transfer" && <p className={cn("text-sm leading-relaxed", muted)}>{t("transferText")}</p>}
            <p className={cn("text-[11px] leading-relaxed", muted)}>{t("noReal")}</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" className={cn(ghost, "mt-5 h-12")} onClick={() => setStep("method")}>← {t("back")}</button>
              <button type="button" disabled={method === "blik" && code.length < 6} className={cn(main, "mt-0")} onClick={() => setStep("confirm")}>{t("pay")}</button>
            </div>
          </div>
        )}

        {step === "confirm" && (
          <div className="mt-5">
            <p className={cn("text-[11px] tracking-[0.18em] uppercase", muted)}>{t(method === "card" ? "secure" : method === "blik" ? "bankApp" : method === "p24" ? "bankPage" : method === "transfer" ? "bankTransfer" : "wallet", { bank })}</p>
            <p className={cn("mt-2 text-sm leading-relaxed", muted)}>{t("choose")}</p>
            <div className="mt-4 grid gap-2">
              <button type="button" className={main.replace("mt-5 ", "")} onClick={() => void finish("success")}>✓ {t("approve")}</button>
              <button type="button" className={ghost} onClick={() => void finish("declined")}>✕ {t("decline")}</button>
              <button type="button" className={ghost} onClick={() => void finish("pending")}>… {t("leavePending")}</button>
            </div>
          </div>
        )}

        {step === "work" && (
          <div className="mt-6 space-y-2" aria-live="polite">
            {[0, 1, 2, 3].map((i) => (
              <p key={i} className={cn("flex items-center gap-3 text-sm transition-opacity", i <= phase ? "opacity-100" : "opacity-30")}>
                <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px]", i < phase ? "border-emerald-500 bg-emerald-500/20 text-emerald-500" : "border-current", i === phase && "animate-pulse")}>{i < phase ? "✓" : ""}</span>
                {t(`work.${i}`)}
              </p>
            ))}
          </div>
        )}

        {step === "done" && res && (
          <div className="mt-6 text-center">
            <span className={cn("mx-auto flex h-16 w-16 animate-[hov-pop_.6s_ease-out] items-center justify-center rounded-full border-2 text-2xl", res.ok ? "border-emerald-500 text-emerald-500" : "border-amber-500 text-amber-500")}>{res.ok ? "✓" : "!"}</span>
            <p className="mt-4 font-display text-2xl">{t(`result.${["success", "declined", "pending", "insufficient", "state"].includes(res.outcome) ? res.outcome : "error"}`)}</p>
            {typeof res.balance === "number" && <p className={cn("mt-2 text-xs", muted)}>{t("balance")}: <span className="font-mono">{money(res.balance, (res.currency as "PLN" | "EUR") ?? currency)}</span></p>}
            <button type="button" className={main} onClick={onClose}>{t(res.ok && onDone ? "go" : "close")}</button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
