"use client";
/**
 * The level of the section being viewed (Admin › HOV APP › Areas). Open → the page. Account → sign in first.
 * Venus Point / Premium / either → a lock card with the price over a blurred preview of the page. Coming soon and
 * hidden → a closed card. Unlocking an area goes through `app_unlock("area.<key>")`, checked on the server.
 * Administrators see everything open unless they are trying the app as a test profile.
 */
import { lightImg } from "@/lib/light-img";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { areaOf, type AreaRule } from "@/lib/app-areas";
import { cn } from "@/lib/cn";
import { appSignIn } from "./Gate";
import { useAppConfig } from "./AppConfig";
import { useAppAccount } from "./useAppAccount";

const say = (l: { pl: string; en: string; it: string }, locale: string) => (l[locale as "pl" | "en" | "it"] || l.en || l.pl || l.it || "").trim();

export function useArea(key: string | null) {
  const { areas } = useAppConfig();
  const rule: AreaRule | null = key ? areas.rules[key] ?? null : null;
  const { account, premium, vip, sim, unlock, unlocked, loading } = useAppAccount();
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<"" | "credits" | "premium" | "closed" | "error">("");
  const kind = `area.${key ?? ""}`;
  const paidMode = rule?.mode === "credits" || rule?.mode === "either" || rule?.mode === "premium";
  useEffect(() => {
    setPaid(false);
    if (!account || !key || !paidMode) return;
    let off = false;
    void unlocked(kind).then((l) => { if (!off && l.length > 0) setPaid(true); });
    return () => { off = true; };
  }, [account?.id, sim?.id, key, paidMode]); // eslint-disable-line react-hooks/exhaustive-deps
  const mode = rule?.mode ?? "open";
  const open = vip || mode === "open" || (mode === "account" && !!account) || (paidMode && (paid || (premium && mode !== "credits")));
  const go = async () => {
    if (!account || !key) return;
    setBusy(true);
    setErr("");
    const r = await unlock(kind, "");
    setBusy(false);
    if (r.ok) { setPaid(true); return; }
    const need = (r as { need?: string }).need;
    setErr(need === "premium" ? "premium" : need === "closed" ? "closed" : typeof (r as { cost?: number }).cost === "number" ? "credits" : "error");
  };
  return { rule, mode, open, busy, err, unlock: go, signedIn: !!account, credits: account?.credits ?? 0, loading };
}

/** Wraps every page of the app: shows it, or the card of its area. */
export function AreaGate({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "";
  const area = areaOf(path);
  const a = useArea(area?.key ?? null);
  const t = useTranslations("HovApp.area");
  const tg = useTranslations("HovApp.gate");
  const locale = useLocale();
  if (!area || !a.rule || a.open) return <>{children}</>;
  // While the account loads, a quiet placeholder (no flash of the lock for members who already paid).
  if (a.loading) return <div className="mx-auto mt-16 h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-[color:var(--app-gold)]" aria-hidden />;
  const r = a.rule;
  const name = say(area.label, locale);
  const title = say(r.title, locale) || name;
  const closed = r.mode === "soon" || r.mode === "hidden";
  const text = say(r.text, locale) || t(`text.${r.mode}`, { cost: r.cost, name });
  const gold = "bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[#1A0410]";
  const btn = "flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-center text-[11px] leading-tight tracking-[0.14em] uppercase";
  const card = (
    <div className="relative overflow-hidden rounded-2xl border border-[color:var(--app-gold)]/40 bg-black/45 p-5 text-[color:var(--app-ink)] backdrop-blur-md" data-area={area.key}>
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgb(var(--app-halo)/.35),transparent_70%)]" />
      {r.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...lightImg(r.image, 390)} alt="" className="-mx-5 -mt-5 mb-4 h-40 w-[calc(100%+2.5rem)] max-w-none object-cover" />
      )}
      <p className="flex items-center gap-2 text-[11px] tracking-[0.21em] text-[color:var(--app-gold)] uppercase">
        <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4"><path fill="none" stroke="currentColor" strokeWidth="1.6" d={closed ? "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" : "M7 10V7a5 5 0 0 1 10 0v3M5.5 10h13v10h-13z"} /></svg>
        {t(`mode.${r.mode}`)}
      </p>
      <p className="mt-2 font-display text-2xl leading-tight">{title}</p>
      <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-[color:var(--app-ink)]/75">{text}</p>
      <div className="mt-4 grid gap-2">
        {closed ? (
          <Link href="/hovapp" className={cn(btn, "border border-white/20")}>{t("home")}</Link>
        ) : !a.signedIn ? (
          <>
            <Link href={appSignIn(path, "register")} className={cn(btn, gold)}>{tg("join")}</Link>
            <Link href={appSignIn(path, "login")} className={cn(btn, "border border-white/20")}>{tg("signin")}</Link>
          </>
        ) : (
          <>
            {(r.mode === "credits" || r.mode === "either") && (
              <button type="button" disabled={a.busy} onClick={() => void a.unlock()} className={cn(btn, gold, "disabled:opacity-50")}>{a.busy ? "…" : tg("openFor", { cost: r.cost })}</button>
            )}
            {(r.mode === "premium" || r.mode === "either") && (
              <Link href="/hovapp/me#premium" className={cn(btn, r.mode === "premium" ? gold : "border border-white/20")}>{tg("premium")}</Link>
            )}
            {(r.mode === "credits" || r.mode === "either") && <p className="text-center text-[11px] text-[color:var(--app-ink)]/50">{tg("balance", { n: a.credits })}</p>}
          </>
        )}
      </div>
      {a.err && (
        <p className="mt-3 text-sm text-[color:var(--app-glow)]" aria-live="polite">
          {a.err === "closed" ? t("text.soon", { cost: r.cost, name }) : tg(`err.${a.err}`, { cost: r.cost, n: a.credits })}{" "}
          {a.err !== "error" && a.err !== "closed" && <Link href="/hovapp/me#premium" className="underline">{tg("getCredits")}</Link>}
        </p>
      )}
    </div>
  );
  if (!r.preview || r.mode === "hidden") return <div className="mx-auto max-w-md pt-6">{card}</div>;
  return (
    <div className="relative">
      <div aria-hidden inert className="pointer-events-none max-h-[70vh] overflow-hidden opacity-70 blur-[7px] select-none [mask-image:linear-gradient(#000_40%,transparent)]">{children}</div>
      <div className="absolute inset-x-0 top-10 z-10 mx-auto max-w-md px-1">{card}</div>
    </div>
  );
}
