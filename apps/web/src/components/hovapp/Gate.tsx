"use client";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { ACCESS_DEFAULT, type Gate } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { useAppConfig } from "./AppConfig";
import { useAppAccount } from "./useAppAccount";

/** Where the app's sign-in screen is, coming back to this page afterwards. */
export function appSignIn(path: string, mode: "login" | "register" = "register") {
  return `/hovapp/login?mode=${mode}&next=${encodeURIComponent(path.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/hovapp")}`;
}

/**
 * Is a paid part of the app open for this member? Follows the rule set in Admin › HOV APP › Access
 * (free, Premium only, credits only, or Premium or credits; once or every use). Administrators see everything,
 * unless they are trying the app as a test profile.
 */
export function useGate(kind: string, key = "") {
  const { access } = useAppConfig();
  const g: Gate = access.gates[kind] ?? ACCESS_DEFAULT[kind] ?? { mode: "either", cost: 10, per: "once" };
  const { account, premium, realPremium, vip, sim, unlock, unlocked } = useAppAccount();
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<"" | "credits" | "premium" | "error">("");
  useEffect(() => {
    setPaid(false);
    if (!account || g.per !== "once" || g.mode === "free") return;
    let off = false;
    void unlocked(kind).then((l) => { if (!off && l.includes(key)) setPaid(true); });
    return () => { off = true; };
  }, [account?.id, sim?.id, kind, key, g.per, g.mode, unlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  const free = g.mode === "free" || vip || (premium && (g.mode === "premium" || g.mode === "either"));
  const open = free || paid;
  const need: "signin" | "premium" | "credits" = !account ? "signin" : g.mode === "premium" ? "premium" : "credits";
  const go = async () => {
    if (!account) return false;
    setBusy(true);
    setErr("");
    const r = await unlock(kind, g.per === "once" ? key : `${key}${key ? "." : ""}${Date.now().toString(36)}`);
    setBusy(false);
    if (r.ok) { setPaid(true); return true; }
    setErr(r.need === "premium" ? "premium" : typeof r.cost === "number" ? "credits" : "error");
    return false;
  };
  return { open, gate: g, need, cost: g.cost, busy, err, unlock: go, credits: account?.credits ?? 0, premium: realPremium, vip, signedIn: !!account };
}

/** The card shown in place of a paid part: unlock with credits, join Premium, or sign in. */
export function LockCard({ kind, gate, title, text, className, compact }: { kind: string; gate: ReturnType<typeof useGate>; title?: string; text?: string; className?: string; compact?: boolean }) {
  const t = useTranslations("HovApp.gate");
  const path = usePathname() ?? "/hovapp";
  const { gate: g, need, busy, err, credits } = gate;
  const gold = "bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[#1A0410]";
  const btn = "flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-center text-[11px] leading-tight tracking-[0.14em] uppercase";
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-[color:var(--app-gold)]/40 bg-black/35 text-[color:var(--app-ink)]", compact ? "p-4" : "p-5", className)} data-gate={kind}>
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgb(var(--app-halo)/.35),transparent_70%)]" />
      <p className="flex items-center gap-2 text-[11px] tracking-[0.21em] text-[color:var(--app-gold)] uppercase">
        <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4"><path fill="none" stroke="currentColor" strokeWidth="1.6" d="M7 10V7a5 5 0 0 1 10 0v3M5.5 10h13v10h-13z" /></svg>
        {t(`mode.${g.mode === "free" ? "either" : g.mode}`)}
      </p>
      <p className={cn("mt-2 font-display leading-tight", compact ? "text-xl" : "text-2xl")}>{title ?? t("title")}</p>
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{text ?? t(`text.${need === "signin" ? "signin" : g.mode === "premium" ? "premium" : g.mode === "credits" ? "credits" : "either"}`, { cost: g.cost })}</p>
      {need === "signin" ? (
        <div className="mt-4 grid gap-2">
          <Link href={appSignIn(path, "register")} className={cn(btn, gold)}>{t("join")}</Link>
          <Link href={appSignIn(path, "login")} className={cn(btn, "border border-white/20")}>{t("signin")}</Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-2">
          {g.mode !== "premium" && (
            <button type="button" disabled={busy} onClick={() => void gate.unlock()} className={cn(btn, gold, "disabled:opacity-50")}>
              {busy ? "…" : t(g.per === "use" ? "useFor" : "openFor", { cost: g.cost })}
            </button>
          )}
          {(g.mode === "premium" || g.mode === "either") && (
            <Link href="/hovapp/me#premium" className={cn(btn, g.mode === "premium" ? gold : "border border-white/20")}>{t("premium")}</Link>
          )}
          {g.mode !== "premium" && <p className="text-center text-[11px] text-[color:var(--app-ink)]/50">{t("balance", { n: credits })}</p>}
        </div>
      )}
      {err && (
        <p className="mt-3 text-sm text-[color:var(--app-glow)]" aria-live="polite">
          {t(`err.${err}`, { cost: g.cost, n: credits })}{" "}
          {err !== "error" && <Link href="/hovapp/me#premium" className="underline">{t("getCredits")}</Link>}
        </p>
      )}
    </div>
  );
}

/** Shows `children` when open; otherwise a blurred teaser (optional) under the lock card. */
export function Gated({ kind, keyId = "", title, text, teaser, children, className }: { kind: string; keyId?: string; title?: string; text?: string; teaser?: React.ReactNode; children: React.ReactNode; className?: string }) {
  const gate = useGate(kind, keyId);
  if (gate.open) return <>{children}</>;
  return (
    <div className={cn("relative", className)}>
      {teaser && <div aria-hidden className="pointer-events-none max-h-56 overflow-hidden opacity-60 blur-[6px] select-none [mask-image:linear-gradient(#000,transparent)]">{teaser}</div>}
      <LockCard kind={kind} gate={gate} title={title} text={text} className={teaser ? "-mt-24" : undefined} />
    </div>
  );
}
