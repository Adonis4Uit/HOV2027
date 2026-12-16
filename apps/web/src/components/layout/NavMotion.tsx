"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { SiteFx } from "@/lib/site-themes";

const MIN_VEIL = 480;
const strip = (p: string) => {
  const parts = p.split("/");
  if ((routing.locales as readonly string[]).includes(parts[1] ?? "")) parts.splice(1, 1);
  return (parts.join("/") || "/").replace(/\/$/, "") || "/";
};

/**
 * App-like navigation, the same on every move:
 *  - a thin gold line runs across the top;
 *  - the Venus orb veils the page between header and bottom bar for at least half a second, so the
 *    change always reads as one calm step (instant pages included) and half-rendered pages are never seen;
 *  - the next page slides in from the side it was asked from (bottom-bar tabs follow their order,
 *    browser back comes from the left). Direction goes on <html data-navdir>, read by `.hov-page`.
 * Quick repeated taps only move the target: the veil lifts once, on the last page asked for.
 */
export function NavMotion({ fx = "orb", curtain }: { fx?: SiteFx["nav"]; curtain?: { color: string; mark: string; logo: string } }) {
  const path = usePathname();
  const [state, setState] = useState<"idle" | "on" | "done">("idle");
  const [veil, setVeil] = useState(false);
  const tab = useRef<number | null>(null);
  const first = useRef(true);
  const target = useRef<{ path: string; at: number; hash: boolean } | null>(null);
  const hide = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = document.documentElement;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const url = new URL(href, location.href);
      if (url.pathname === location.pathname) return;
      const i = a.dataset.tabIndex !== undefined ? Number(a.dataset.tabIndex) : null;
      let dir = "fwd";
      if (i !== null && tab.current !== null) dir = i < tab.current ? "back" : "fwd";
      // Decide after React's own handlers ran: a link that opens a sheet calls preventDefault.
      setTimeout(() => {
        if (e.defaultPrevented) return;
        if (i !== null) tab.current = i;
        el.dataset.navdir = dir;
        window.clearTimeout(hide.current);
        target.current = { path: strip(url.pathname), at: performance.now(), hash: !!url.hash };
        setState("on");
        setVeil(true);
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
    const tgt = target.current;
    // Still on the way to a later tap: keep the veil.
    if (tgt && strip(path) !== tgt.path) return;
    const wait = tgt ? Math.max(0, MIN_VEIL - (performance.now() - tgt.at)) : 0;
    window.clearTimeout(hide.current);
    hide.current = window.setTimeout(() => {
      target.current = null;
      // A new page opens at its top (a link to a section keeps its anchor; back keeps its place).
      if (tgt && !tgt.hash) window.scrollTo({ top: 0, behavior: "auto" });
      setVeil(false);
      setState((s) => (s === "on" ? "done" : s));
    }, wait);
    const done = window.setTimeout(() => setState("idle"), wait + 650);
    // The page has entered: next time, unless told otherwise, it is a forward move.
    const id = window.setTimeout(() => {
      document.documentElement.dataset.navdir = "fwd";
    }, wait + 700);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(done);
    };
  }, [path]);

  // Safety: never leave the line or the veil on (a cancelled or failed navigation).
  useEffect(() => {
    if (state !== "on") return;
    const id = window.setTimeout(() => {
      target.current = null;
      setVeil(false);
      setState("idle");
    }, 9000);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <>
      <div aria-hidden className="hov-navline" data-state={state} />
      {fx === "curtain" ? (
        /* Velvet curtains close over the old page and open on the new one (Admin › Theme Site › Effects). */
        <div aria-hidden className="hov-curtain" data-on={veil ? "1" : undefined} style={curtain?.color ? ({ ["--hov-curtain" as string]: curtain.color } as React.CSSProperties) : undefined}>
          <span className="hov-curtain__side hov-curtain__side--l" />
          <span className="hov-curtain__side hov-curtain__side--r" />
          <span className="hov-curtain__valance" />
          <span className="hov-curtain__mark">
            {curtain?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={curtain.logo} alt="" className="h-20 w-auto max-w-[40vw] object-contain" />
            ) : (curtain?.mark ?? "♀")}
          </span>
        </div>
      ) : fx === "stars" ? (
        <div aria-hidden className="hov-veil hov-veil--stars" data-on={veil ? "1" : undefined}>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="hov-veil__star" style={{ ["--a" as string]: `${(i * 360) / 14}deg`, ["--d" as string]: `${(i % 4) * 0.08}s` }}>✦</span>
          ))}
          <span className="font-display text-4xl text-gold">♀</span>
        </div>
      ) : fx === "orb" ? (
        <div aria-hidden className="hov-veil" data-on={veil ? "1" : undefined}>
          <div className="hov-veil__orb">
            <span className="absolute inset-0 animate-[hov-spin_2.4s_linear_infinite] rounded-full border border-dashed border-gold/50" />
            <span className="absolute inset-3 animate-[hov-spin_5s_linear_infinite_reverse] rounded-full border border-hairline" />
            <span className="absolute top-0 left-1/2 -mt-1 -ml-1 h-2 w-2 animate-[hov-spin_2.4s_linear_infinite] rounded-full bg-gold [transform-origin:4px_52px]" />
            <span className="absolute inset-0 flex items-center justify-center font-display text-3xl text-gold">♀</span>
          </div>
        </div>
      ) : null}
    </>
  );
}
