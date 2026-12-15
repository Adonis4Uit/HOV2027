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

/** Where a new page should start: its anchor (#id) if it has one, otherwise the top. */
function placeNewPage() {
  const id = decodeURIComponent(location.hash.slice(1));
  const el = id ? document.getElementById(id) : null;
  if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - HEADER);
  else scrollToY(0);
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
    const onPop = () => { popped.current = true; };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (location.hash) requestAnimationFrame(() => setTimeout(placeNewPage, 60));
      return;
    }
    if (popped.current) {
      popped.current = false;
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
    placeNewPage();
    requestAnimationFrame(placeNewPage);
    const id = window.setTimeout(() => location.hash && placeNewPage(), 400);
    return () => window.clearTimeout(id);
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
