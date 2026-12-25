"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { EnterFx, NavFx } from "@/lib/page-fx";
import { shellOf } from "@/lib/shells";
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
  const tab = useRef<number | null>(null), first = useRef(true), done = useRef(-1), back = useRef(false);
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
    /** The link of a click that changes page, or null. */
    const pageLink = (e: MouseEvent): { a: HTMLAnchorElement; url: URL } | null => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.hasAttribute("data-nopage")) return null;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return null;
      const url = new URL(href, location.href);
      return url.pathname === location.pathname || NOT_A_PAGE.test(url.pathname) || shellOf(url.pathname) !== shellOf(location.pathname) ? null : { a, url };
    };
    let again = false; // the click we give back once the cover is closed
    // A full cover first closes on the old page, then the link opens: otherwise a page already in memory would change under
    // the eyes while the curtain is still closing.
    const onHold = (e: MouseEvent) => {
      const { fx: f } = cfg.current;
      if (again || SEE_THROUGH.has(f) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const l = pageLink(e);
      if (!l || (e.target as Element).closest("button") || document.documentElement.hasAttribute("data-held")) return;
      e.preventDefault(); e.stopPropagation();
      clear(); calmGuard(); target.current = null;
      setLine("on"); setCover("in");
      later(() => {
        if (!l.a.isConnected) { location.assign(l.url.href); return; }
        again = true; l.a.click(); again = false;
        // The link had something else to do (a swipe, a sheet): the cover opens again on the same page.
        if (!target.current) { open(); setLine("idle"); }
      }, CLOSE);
    };
    const onClick = (e: MouseEvent) => {
      const l = pageLink(e);
      if (!l || document.documentElement.hasAttribute("data-held")) return;
      // Last of all, after every handler of the page. next/link stops the browser's own loading for every page it opens, so a
      // prevented click is still a page change; the few links that open something else say so with data-nopage, or stop the click.
      const { a, url } = l;
      const i = a.dataset.tabIndex !== undefined ? Number(a.dataset.tabIndex) : null;
      back.current = i !== null && tab.current !== null && i < tab.current;
      if (i !== null) tab.current = i;
      clear(); calmGuard();
      target.current = { path: strip(url.pathname), at: performance.now() - (again ? REST - 140 : 0), hash: !!url.hash };
      setLine("on");
      if (cfg.current.fx !== "none" && !matchMedia("(prefers-reduced-motion: reduce)").matches) setCover("in");
      // A page that takes too long: the cover opens again on the old page and the line goes on for a while.
      guard.current = [window.setTimeout(open, 7000), window.setTimeout(() => { target.current = null; setLine("idle"); }, 20000)];
    };
    const onPop = (e: PopStateEvent) => { if (e.timeStamp !== done.current) back.current = true; };
    // Coming back with the browser's own memory of the page: nothing may be left over it.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) { clear(); calmGuard(); target.current = null; setCover(""); setLine("idle"); } };
    window.addEventListener("click", onHold, true);
    window.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("click", onHold, true);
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
    const tgt = target.current, ev = window.event, went = back.current || ev?.type === "popstate", { fx: f, enter: en } = cfg.current;
    back.current = false; if (ev?.type === "popstate") done.current = ev.timeStamp; // the router draws the old page inside the same event
    // A new page opens at its top (a link to a section keeps its anchor; back keeps its place).
    if (tgt && !tgt.hash) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    const come = () => { runEnter(en, went); setN((x) => x + 1); };
    if (!tgt) { come(); open(); return; }
    // Another address than the one tapped (a redirect): give a later page a moment, then open anyway.
    const wait = Math.max(0, (SEE_THROUGH.has(f) ? SOFT : REST) - (performance.now() - tgt.at)) + (strip(path) === tgt.path ? 0 : 350);
    if (SEE_THROUGH.has(f)) { come(); later(finish, f === "none" ? 0 : wait); } else later(() => { come(); finish(); }, wait);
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
