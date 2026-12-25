"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { say3 } from "@/lib/app-brand";
import { cn } from "@/lib/cn";
import { useAppConfig } from "./AppConfig";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "hov.app.install";

/** The browser's install offer for the HOV APP manifest (its own name and icon, not the boutique's). */
let saved: PromptEvent | null = null;
const subs = new Set<() => void>();
const FLAG = "hov.app.installed";
const flag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(FLAG, "1");
    else localStorage.removeItem(FLAG);
  } catch { /* storage blocked */ }
};
if (typeof window !== "undefined") {
  // Caught by the small script in the app layout if it came before this code was loaded.
  saved = ((window as Window & { __hovBip?: PromptEvent }).__hovBip as PromptEvent | undefined) ?? null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    saved = e as PromptEvent;
    flag(false);
    subs.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    saved = null;
    flag(true);
    subs.forEach((f) => f());
  });
}

function useInstall() {
  const [, bump] = useState(0);
  const [env, setEnv] = useState({ installed: false, ios: false, ready: false });
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    const standalone = /\bHOV(?:App|Desktop)\//.test(navigator.userAgent) || window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) flag(true);
    let known = false;
    try { known = localStorage.getItem(FLAG) === "1"; } catch { /* storage blocked */ }
    setEnv({ installed: standalone || (known && !saved), ios: /iphone|ipad|ipod/i.test(navigator.userAgent), ready: true });
    return () => void subs.delete(f);
  }, []);
  const run = async () => {
    if (!saved) return false;
    await saved.prompt();
    const r = await saved.userChoice.catch(() => null);
    saved = null;
    if (r?.outcome === "accepted") flag(true);
    subs.forEach((f) => f());
    return true;
  };
  return { ...env, can: !!saved, run };
}

/**
 * «Install HOV Venus App»: a card in Me, and (once in a while) a small invitation at the bottom. Android and desktop
 * use the browser's own install window; iPhone gets the two steps (Share › Add to Home Screen). Never inside the
 * installed app. On/off in Admin › HOV APP › Design › Opening and installed app.
 */
export function AppInstall({ variant = "card" }: { variant?: "card" | "sheet" }) {
  const t = useTranslations("HovApp.install");
  const locale = useLocale();
  const { brand } = useAppConfig();
  const { installed, ios, ready, can, run } = useInstall();
  const [hint, setHint] = useState(false);
  const [show, setShow] = useState(false);
  const on = brand.opening?.install !== false;
  const name = say3(brand.opening?.appName ?? { pl: "", en: "", it: "" }, locale) || "HOV Venus App";
  const icon = brand.icon || "/brand/hovapp-192.png";

  // The invitation: after 30 seconds of use, at most once every 10 days (closed = 3 days).
  useEffect(() => {
    if (variant !== "sheet" || !on) return;
    try {
      if (Number(localStorage.getItem(KEY) ?? 0) > Date.now()) return;
    } catch { return; }
    const id = window.setTimeout(() => setShow(true), 30000);
    return () => window.clearTimeout(id);
  }, [variant, on]);
  const rest = (days: number) => {
    setShow(false);
    try { localStorage.setItem(KEY, String(Date.now() + days * 86400000)); } catch { /* storage blocked */ }
  };

  if (!ready || !on || installed || (!can && !ios)) return null;
  const press = async () => {
    if (can) { if (await run()) rest(60); }
    else setHint((h) => !h);
  };

  const body = (
    <>
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-[1.1rem] shadow-[0_8px_24px_-8px_rgb(var(--app-halo)/.8)] ring-1 ring-white/15" />
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.22em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
          <p className="mt-1 font-display text-xl leading-tight">{name}</p>
          <p className="mt-1 text-xs leading-relaxed text-[color:var(--app-ink)]/65">{t("lead")}</p>
        </div>
      </div>
      <button type="button" onClick={() => void press()} className="mt-4 flex h-11 w-full items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-5 text-center text-[11px] leading-tight font-medium tracking-[0.16em] text-[#1A0410] uppercase">{t("cta")}</button>
      {hint && <p className="mt-3 rounded-xl bg-black/25 px-4 py-3 text-xs leading-relaxed text-[color:var(--app-ink)]/80">{t("ios")}</p>}
    </>
  );

  if (variant === "card") return <section className="rounded-[2rem] border border-[color:var(--app-gold)]/30 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.35),rgb(var(--app-deep)/.6))] p-5">{body}</section>;
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] px-3" role="dialog" aria-label={name}>
      <div className={cn("relative mx-auto max-w-md rounded-[1.6rem] border border-white/12 bg-[color:var(--app-panel)] p-5 pr-12 shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)] animate-[hov-app-in_.5s_cubic-bezier(.2,.8,.2,1)_backwards]")}>
        <button type="button" onClick={() => rest(3)} aria-label={t("close")} className="absolute top-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full text-[color:var(--app-ink)]/60 hover:bg-white/10">✕</button>
        {body}
        <button type="button" onClick={() => rest(10)} className="mt-2 w-full text-center text-[11px] text-[color:var(--app-ink)]/50 underline underline-offset-2">{t("later")}</button>
      </div>
    </div>
  );
}
