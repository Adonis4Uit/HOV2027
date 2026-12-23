"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { EnterFx, NavFx } from "@/lib/page-fx";
import { EnterLayer, NavCover, runEnter, SEE_THROUGH, type CoverLook, type CoverState } from "./PageFx";

const strip = (p: string) => {
  const parts = p.split("/");
  if ((routing.locales as readonly string[]).includes(parts[1] ?? "")) parts.splice(1, 1);
  return (parts.join("/") || "/").replace(/\/$/, "") || "/";
};
/** Files and server routes never change the page: nothing to cover. */
const NOT_A_PAGE = /^\/(api|files|gen|_next|i18n|brand)\/|\.[a-z0-9]{2,5}$/i;
const CLOSE = 400, OPEN = 760, REST = 560, SOFT = 430;

/**
 * Page changes, the same on every move (choices in lib/page-fx.ts, drawings in PageFx.tsx):
 *  - a tap on a link starts the golden line at the top and the chosen cover closes over the page that is there;
 *  - the old page stays until the new one is ready (there is no loading page: nothing white is ever shown);
 *  - the new page comes in with the chosen opening and the cover opens on it.
 * Quick repeated taps only move the target. A redirect, a slow or a failed page never leaves the cover closed.
 */
export function NavMotion({ fx = "orb", enter = "rise", look }: { fx?: NavFx; enter?: EnterFx; look?: CoverLook }) {
  const path = usePathname();
  const [line, setLine] = useState<"idle" | "on" | "done">("idle");
  const [cover, setCover] = useState<CoverState>("");
  const [n, setN] = useState(0);
  const tab = useRef<number | null>(null), first = useRef(true), back = useRef(false);
  const target = useRef<{ path: string; at: number; hash: boolean } | null>(null);
  const timers = useRef<number[]>([]), guard = useRef<number[]>([]);
  const cfg = useRef({ fx, enter }); cfg.current = { fx, enter };

  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const calmGuard = () => { guard.current.forEach(clearTimeout); guard.current = []; };
  /** The cover opens and is taken away. */
  const open = () => { setCover((c) => (c ? "out" : "")); later(() => setCover(""), OPEN); };
  const finish = () => { target.current = null; calmGuard(); open(); setLine((s) => (s === "on" ? "done" : s)); later(() => setLine("idle"), 650); };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const url = new URL(href, location.href);
      if (url.pathname === location.pathname || NOT_A_PAGE.test(url.pathname)) return;
      // next/link stops the browser's own loading for every page it opens, so a prevented click is still a page change;
      // the few links that open something else instead say so with data-nopage, the others stop the click before it gets here.
      if (a.hasAttribute("data-nopage")) return;
      const i = a.dataset.tabIndex !== undefined ? Number(a.dataset.tabIndex) : null;
      back.current = i !== null && tab.current !== null && i < tab.current;
      if (i !== null) tab.current = i;
      clear(); calmGuard();
      target.current = { path: strip(url.pathname), at: performance.now(), hash: !!url.hash };
      setLine("on");
      if (cfg.current.fx !== "none" && !matchMedia("(prefers-reduced-motion: reduce)").matches) setCover("in");
      // A page that takes too long: the cover opens again on the old page and the line goes on for a while.
      guard.current = [window.setTimeout(open, 7000), window.setTimeout(() => { target.current = null; setLine("idle"); }, 20000)];
    };
    const onPop = () => { back.current = true; };
    // Coming back with the browser's own memory of the page: nothing may be left over it.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) { clear(); calmGuard(); target.current = null; setCover(""); setLine("idle"); } };
    window.addEventListener("click", onClick); // last of all, after every handler of the page
    window.addEventListener("popstate", onPop);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pageshow", onShow);
      clear(); calmGuard();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The new page is in the document but not painted yet.
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    document.documentElement.dataset.nav = "1"; // from now on the openings are played here, not by the style sheet
    clear();
    const tgt = target.current, went = back.current, { fx: f, enter: en } = cfg.current;
    back.current = false;
    // A new page opens at its top (a link to a section keeps its anchor; back keeps its place).
    if (tgt && !tgt.hash) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    const come = () => { runEnter(en, went); setN((x) => x + 1); };
    if (!tgt) { come(); open(); return; }
    // Another address than the one tapped (a redirect): give a later page a moment, then open anyway.
    const wait = Math.max(0, (SEE_THROUGH.has(f) ? SOFT : REST) - (performance.now() - tgt.at)) + (strip(path) === tgt.path ? 0 : 350);
    if (SEE_THROUGH.has(f)) { come(); later(finish, f === "none" ? 0 : wait); } else later(() => { come(); finish(); }, Math.max(wait, CLOSE - (performance.now() - tgt.at)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  return (
    <>
      <div aria-hidden className="hov-navline" data-state={line} />
      <EnterLayer kind={enter} n={n} />
      <NavCover kind={fx} s={cover} look={look} />
    </>
  );
}
