"use client";
import Lenis from "lenis";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

let lenis: Lenis | null = null;
const HEADER = 96;

function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  window.scrollTo({ top: y, left: 0, behavior: "instant" as ScrollBehavior });
}

/** Where an element should sit: under the header (its own scroll-margin-top when it has one). */
function yOf(el: HTMLElement) {
  const m = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - (m > 0 ? m : HEADER));
}

let stopSettle: (() => void) | null = null;
/**
 * Where a new page should start: its anchor (#id) if it has one, the results it was opened for ([data-land], put by the page itself:
 * the shop opened with a search or a filter in the address), otherwise the top. Pages stream in, images
 * take their space and the router may scroll on its own, so for a short while the place is kept (or the anchor
 * is waited for), until the visitor touches, scrolls or types.
 */
function placeNewPage() {
  stopSettle?.();
  const id = decodeURIComponent(location.hash.slice(1));
  const until = performance.now() + (id ? 4500 : 1400);
  let found = 0;
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(ev, stop, true);
    if (stopSettle === stop) stopSettle = null;
  };
  for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(ev, stop, { capture: true, passive: true });
  stopSettle = stop;
  const tick = () => {
    const el = id ? document.getElementById(decodeURIComponent(location.hash.slice(1)) || id) : document.querySelector<HTMLElement>("[data-land]");
    let y: number | null = id ? null : 0;
    if (el) {
      if (!found) found = performance.now();
      y = yOf(el);
    }
    if (y !== null && Math.abs(window.scrollY - y) > 2) scrollToY(y);
    const end = id && found ? Math.min(until, found + 1600) : until;
    if (performance.now() < end) raf = requestAnimationFrame(tick);
    else stop();
  };
  tick();
}

/**
 * Page position on every navigation: a new page starts at the top (or at its #anchor); Back and Forward
 * return to where the visitor was. Plus Lenis' weighted scrolling on desktop (not on touch or reduced motion).
 */
function ScrollManager() {
  const path = usePathname();
  const search = useSearchParams();
  const popped = useRef(false);
  const first = useRef(true);
  const last = useRef(path);
  const tapped = useRef("");
  const done = useRef(-1);
  const key = `${path}?${search.toString()}`;

  useEffect(() => {
    history.scrollRestoration = "manual";
    const saved = (): Record<string, number> => {
      try { return JSON.parse(sessionStorage.getItem("hov.scroll") ?? "{}"); } catch { return {}; }
    };
    let t = 0;
    const onScroll = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        try {
          const m = saved();
          m[`${location.pathname}?${location.search.slice(1)}`] = window.scrollY;
          sessionStorage.setItem("hov.scroll", JSON.stringify(m));
        } catch { /* storage blocked */ }
      }, 120);
    };
    const onPop = (e: PopStateEvent) => { if (e.timeStamp !== done.current) popped.current = true; };
    window.addEventListener("scroll", onScroll, { passive: true });
    // The last link tapped: the only way to tell a link to a section of this same page from a tool that writes its choice in the address.
    const onTap = (e: MouseEvent) => { tapped.current = (e.target as Element | null)?.closest?.("a")?.href ?? ""; };
    window.addEventListener("popstate", onPop);
    window.addEventListener("click", onTap, true);
    return () => {
      stopSettle?.();
      window.removeEventListener("click", onTap, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    const same = last.current === path;
    last.current = path;
    if (first.current) {
      first.current = false;
      if (location.hash || location.search) requestAnimationFrame(() => setTimeout(placeNewPage, 60));
      return;
    }
    // Going back, the router draws the old page inside the very same event, before our own listener hears of it.
    const ev = window.event;
    if (popped.current || ev?.type === "popstate") {
      popped.current = false; done.current = ev?.type === "popstate" ? ev.timeStamp : -1;
      let y = 0;
      try { y = JSON.parse(sessionStorage.getItem("hov.scroll") ?? "{}")[`${location.pathname}?${location.search.slice(1)}`] ?? 0; } catch { /* none */ }
      // The page may still be streaming (loading shell): wait until it is tall enough, then restore,
      // and once more after images and lazy parts have taken their space.
      let raf = 0;
      let again = 0;
      const start = performance.now();
      const tryRestore = () => {
        const tall = document.documentElement.scrollHeight >= y + window.innerHeight * 0.6;
        if (tall || performance.now() - start > 2500) {
          scrollToY(y);
          again = window.setTimeout(() => scrollToY(y), 450);
          return;
        }
        raf = requestAnimationFrame(tryRestore);
      };
      raf = requestAnimationFrame(tryRestore);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(again);
      };
    }
    // Same page, other words after the «?»: a filter, a search, a tab, a birth date kept in the address. The visitor stays where she is
    // (going up to the top is what a page does, not a choice inside it); the tool itself shows its results. Links are placed by the router.
    if (same) window.dispatchEvent(new Event("hov:address"));
    if (same && !(location.hash && tapped.current === location.href)) return;
    placeNewPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}

export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(pointer: coarse)").matches) return;
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    let raf = 0;
    const loop = (t: number) => {
      lenis?.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
  return (
    <Suspense fallback={null}>
      <ScrollManager />
    </Suspense>
  );
}
