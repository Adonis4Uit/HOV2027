"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { shellOf, watchShells } from "@/lib/shells";

/** One in the root layout: links between site, dashboard and app load the page for real (lib/shells.ts). */
export function ShellGuard() {
  const path = usePathname();
  useEffect(() => watchShells(), []);
  // Safety net (a redirect, the browser's Back): if a public page is still in the document inside the dashboard, reload once.
  useEffect(() => {
    if (shellOf(path) !== "admin") return;
    const id = window.setTimeout(() => {
      if (!document.querySelector("main[data-shop]")) return;
      try { const k = "hov-shell-retry", t = Number(sessionStorage.getItem(k)) || 0; if (Date.now() - t < 10_000) return; sessionStorage.setItem(k, String(Date.now())); } catch { return; }
      location.reload();
    }, 700);
    return () => window.clearTimeout(id);
  }, [path]);
  return null;
}
