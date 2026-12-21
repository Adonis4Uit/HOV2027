"use client";
import { atEnd } from "@/components/layout/ScrollHints";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * A sideways strip with its own round arrows on mouse screens (computers, tablets without touch),
 * like the zodiac strip of the shop. The arrows hide at the ends. Phones just swipe.
 */
export function ArrowStrip({ children, className, wrap }: { children: React.ReactNode; className?: string; wrap?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const mark = () => {
    const el = row.current;
    if (el) setEdge({ start: el.scrollLeft <= 4, end: atEnd(el) });
  };
  useEffect(() => {
    mark();
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(mark);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => ro.disconnect();
  }, []);
  const by = (d: 1 | -1) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.6, behavior: "smooth" });
  return (
    <div className={cn("relative min-w-0", wrap)} data-no-arrows>
      {([-1, 1] as const).map((d) => (
        <button
          key={d}
          type="button"
          aria-label={d > 0 ? "→" : "←"}
          onClick={() => by(d)}
          className={cn(
            "hov-arrow-strip absolute top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-bg text-ink shadow-[0_8px_24px_-10px_rgba(0,0,0,.35)] transition-all duration-300 hover:border-gold hover:text-gold",
            d < 0 ? "-left-2" : "-right-2",
            (d < 0 ? edge.start : edge.end) && "pointer-events-none scale-75 opacity-0",
          )}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d > 0 ? <path d="M5 12h14M13 6l6 6-6 6" /> : <path d="M19 12H5M11 6l-6 6 6 6" />}</svg>
        </button>
      ))}
      <div ref={row} onScroll={mark} className={className} data-lenis-prevent>
        {children}
      </div>
    </div>
  );
}
