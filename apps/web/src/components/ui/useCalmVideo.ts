"use client";
import { useEffect, useRef, useState } from "react";

type Net = { saveData?: boolean; effectiveType?: string };

/**
 * When a silent video over a photo may start: after the page is ready and quiet (so it never slows down what one came to read),
 * not with «reduced motion», data saving or a slow network. It stops while it is off the screen or the page is hidden.
 */
export function useCalmVideo() {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const net = (navigator as Navigator & { connection?: Net }).connection;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || net?.saveData || /2g|3g/.test(net?.effectiveType ?? "")) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = () => { t = setTimeout(() => setOn(true), 1200); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    return () => { clearTimeout(t); window.removeEventListener("load", go); };
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (!on || !v) return;
    let seen = true;
    const sync = () => { if (seen && !document.hidden) void v.play().catch(() => undefined); else v.pause(); };
    const io = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; sync(); });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, [on]);
  return { on, ref };
}
