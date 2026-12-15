"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * App-like navigation feel, mostly for phones:
 *  - a thin gold line runs across the top while the next page loads;
 *  - the next page slides in from the side it was asked from: forward from the right, back
 *    (browser back or a bottom-bar tab to the left) from the left. Bottom-bar tabs set
 *    `data-tab-index` on their links, so moving between tabs follows the tab order.
 * Direction goes on <html data-navdir>, read by `.hov-page` in globals.css.
 */
export function NavMotion() {
  const path = usePathname();
  const [state, setState] = useState<"idle" | "on" | "done">("idle");
  const tab = useRef<number | null>(null);
  const first = useRef(true);

  useEffect(() => {
    const el = document.documentElement;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const url = new URL(href, location.href);
      if (url.pathname === location.pathname) return;
      const i = a.dataset.tabIndex !== undefined ? Number(a.dataset.tabIndex) : null;
      let dir = "fwd";
      if (i !== null && tab.current !== null) dir = i < tab.current ? "back" : "fwd";
      if (i !== null) tab.current = i;
      // Decide after React's own handlers ran: a link that opens a sheet calls preventDefault.
      setTimeout(() => {
        if (e.defaultPrevented) return;
        el.dataset.navdir = dir;
        setState("on");
      }, 0);
    };
    const onPop = () => {
      el.dataset.navdir = "back";
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setState((s) => (s === "on" ? "done" : s));
    const done = window.setTimeout(() => setState("idle"), 650);
    // The page has entered: next time, unless told otherwise, it is a forward move.
    const id = window.setTimeout(() => {
      document.documentElement.dataset.navdir = "fwd";
    }, 700);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(done);
    };
  }, [path]);

  // Safety: never leave the line running.
  useEffect(() => {
    if (state !== "on") return;
    const id = window.setTimeout(() => setState("idle"), 8000);
    return () => window.clearTimeout(id);
  }, [state]);

  return <div aria-hidden className="hov-navline" data-state={state} />;
}
