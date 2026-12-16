"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "hov.toResult";

/** Scrolls so the element sits just under the fixed header. */
function scrollUnderHeader(el: HTMLElement, smooth: boolean) {
  const h = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hov-header-h")) || 72;
  window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - h - 12), behavior: smooth ? "smooth" : "auto" });
}

/**
 * After a calculation: bring the result into view once it is drawn. A scroll asked for in the same moment as the
 * state change runs before the result exists and does nothing; on phones the keyboard closing also moves the page.
 * If the page reloads right after (a save that lands on a newer deploy), the result is shown again on arrival.
 */
export function useScrollToResult<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [n, setN] = useState(0);
  const go = useCallback(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ p: location.pathname, t: Date.now() }));
      setTimeout(() => sessionStorage.removeItem(KEY), 9000);
    } catch { /* private mode */ }
    // The keyboard goes away first, so the page does not jump back to the field.
    (document.activeElement as HTMLElement | null)?.blur?.();
    setN((x) => x + 1);
  }, []);

  // Asked now: wait for the result, scroll, and scroll once more if the keyboard closing resized the page.
  useEffect(() => {
    if (!n) return;
    let tries = 0;
    let raf = 0;
    let done = false;
    const vv = window.visualViewport;
    const again = () => { if (done && ref.current) scrollUnderHeader(ref.current, false); };
    const tick = () => {
      if (!ref.current) {
        if (tries++ < 120) raf = requestAnimationFrame(tick);
        return;
      }
      done = true;
      scrollUnderHeader(ref.current, true);
    };
    raf = requestAnimationFrame(() => requestAnimationFrame(tick));
    vv?.addEventListener("resize", again);
    const stop = setTimeout(() => vv?.removeEventListener("resize", again), 1200);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(stop);
      vv?.removeEventListener("resize", again);
    };
  }, [n]);

  // Arrived after a reload a moment after "Calculate": show the result again instead of the form.
  useEffect(() => {
    let t = 0;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return;
      const v = JSON.parse(raw) as { p: string; t: number };
      sessionStorage.removeItem(KEY);
      if (v.p !== location.pathname || Date.now() - v.t > 9000) return;
      let left = 40;
      const wait = () => {
        if (ref.current) return scrollUnderHeader(ref.current, true);
        if (left-- > 0) t = window.setTimeout(wait, 150);
      };
      t = window.setTimeout(wait, 250);
    } catch { /* ignore */ }
    return () => clearTimeout(t);
  }, []);

  return [ref, go] as const;
}
