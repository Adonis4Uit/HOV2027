"use client";
import { useEffect } from "react";
import { isSitePath, nativeShell, openOutside } from "@/lib/native";

/**
 * Inside the Android «HOV Venus App» (native/android): links to the boutique open in a browser tab instead of
 * inside the app (Next.js links do not reach the Android side, so they are caught here first), and the page
 * knows it is installed (`html[data-native]`, used to hide the «install the app» offers).
 */
export function NativeBridge() {
  useEffect(() => {
    const shell = nativeShell();
    if (!shell) return;
    document.documentElement.dataset.native = shell;
    if (shell !== "android") return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("download")) return;
      let u: URL;
      try { u = new URL(a.href, window.location.href); } catch { return; }
      const same = u.host === window.location.host;
      if (same && !isSitePath(u.pathname)) return;
      if (!same && !/^https?:$/.test(u.protocol)) return;
      e.preventDefault();
      e.stopPropagation();
      openOutside(u.toString());
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
