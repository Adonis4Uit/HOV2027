"use client";
import { useEffect, useRef } from "react";

/** A gold hairline under the header that fills as the page is read. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - innerHeight;
        if (!bar.current) return;
        // Journal posts have their own reading bar.
        bar.current.style.opacity = document.querySelector("[data-article-body]") ? "0" : "1";
        bar.current.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
      });
    };
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
    };
  }, []);
  return <div ref={bar} aria-hidden className="pointer-events-none fixed top-[var(--hov-header-h)] left-0 z-[51] h-[2px] w-full origin-left scale-x-0 bg-gradient-to-r from-plum via-gold to-[#F3E3BC]" />;
}
