"use client";
import { useEffect, useState } from "react";

/**
 * One copy of the browser's «install» offer for the whole site (menu button, menu card, home strip, invitation).
 * The site layout catches it as early as possible (window.__hovBip) so it is not lost before the page is ready.
 */
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let saved: PromptEvent | null = null;
let done = false;
/** Remembered once the app is installed (or opened installed); cleared when the browser offers it again (uninstalled). */
const FLAG = "hov.installed";
const flag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(FLAG, "1");
    else localStorage.removeItem(FLAG);
  } catch { /* storage blocked */ }
};
const subs = new Set<() => void>();
const ping = () => subs.forEach((f) => f());
if (typeof window !== "undefined") {
  saved = (window as Window & { __hovBip?: PromptEvent }).__hovBip ?? null;
  if (saved) flag(false);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    saved = e as PromptEvent;
    flag(false);
    ping();
  });
  window.addEventListener("appinstalled", () => {
    saved = null;
    done = true;
    flag(true);
    ping();
  });
}

export function useInstall() {
  const [, bump] = useState(0);
  const [env, setEnv] = useState({ ready: false, installed: false, ios: false });
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    // The Android app and the computer app (native/) are installed by definition: no install offers there.
    const standalone = /\bHOV(?:App|Desktop)\//.test(navigator.userAgent) || window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) flag(true);
    let known = false;
    try { known = localStorage.getItem(FLAG) === "1"; } catch { /* storage blocked */ }
    setEnv({
      ready: true,
      installed: standalone || (known && !saved),
      ios: /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent),
    });
    // Chrome (Android and computer) can also tell whether this web app is already installed.
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<{ platform: string }[]> };
    nav.getInstalledRelatedApps?.().then((list) => {
      if (list.some((a) => a.platform === "webapp")) { flag(true); setEnv((e) => ({ ...e, installed: true })); }
    }).catch(() => {});
    return () => void subs.delete(f);
  }, []);
  const run = async () => {
    if (!saved) return false;
    const e = saved;
    await e.prompt();
    const r = await e.userChoice.catch(() => null);
    saved = null;
    if (r?.outcome === "accepted") { done = true; flag(true); }
    ping();
    return r?.outcome === "accepted";
  };
  const installed = env.installed || done;
  /** Something to offer: the browser's window (Android, desktop) or the steps for iPhone. */
  const offer = env.ready && !installed && (!!saved || env.ios);
  return { ...env, installed, can: !!saved, offer, run };
}
