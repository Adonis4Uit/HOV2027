"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/** Sticky chapter index under the header: jumps to each part of the page (signs, astrology, tarots, numbers) and follows the scroll. */
export function SignChapterNav({ items }: { items: { id: string; label: string }[] }) {
  const ta = useTranslations("A11y");
  const [active, setActive] = useState(items[0]?.id ?? "");
  const list = useRef<HTMLOListElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false, p: 0, w: 1 });
  const onScroll = () => {
    const el = list.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdge({ l: el.scrollLeft > 8, r: el.scrollLeft < max - 8, p: max > 0 ? el.scrollLeft / max : 0, w: el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1 });
  };
  const nudge = (dir: 1 | -1) => list.current?.scrollBy({ left: dir * list.current.clientWidth * 0.6, behavior: "smooth" });
  // First visit of the strip: a short peek to the right and back, so it is clear that it scrolls.
  useEffect(() => {
    const el = list.current;
    if (!el || el.scrollWidth <= el.clientWidth + 8 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = setTimeout(() => el.scrollTo({ left: Math.min(110, el.scrollWidth - el.clientWidth), behavior: "smooth" }), 900);
    const b = setTimeout(() => el.scrollTo({ left: 0, behavior: "smooth" }), 1700);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  // Keep the active chapter in view on phones.
  useEffect(() => {
    // Only the strip moves, sideways: scrollIntoView could also move the page while someone is reading.
    const box = list.current, el = box?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);
  useEffect(() => {
    onScroll();
    window.addEventListener("resize", onScroll);
    return () => window.removeEventListener("resize", onScroll);
  }, []);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label={ta("chapters")} data-no-hint className="sticky top-[var(--hov-header-h,64px)] z-30 border-b border-hairline bg-bg/95 backdrop-blur-xl">
      <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-bg via-bg/85 to-transparent transition-opacity", edge.l ? "opacity-100" : "opacity-0")} />
      <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-bg via-bg/90 to-transparent transition-opacity", edge.r ? "opacity-100" : "opacity-0")} />
      <button type="button" tabIndex={-1} aria-hidden onClick={() => nudge(-1)} className={cn("absolute top-1/2 left-2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-gold/50 bg-bg text-gold shadow-md transition-all duration-300", edge.l ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0")}>‹</button>
      <button type="button" tabIndex={-1} aria-hidden onClick={() => nudge(1)} className={cn("absolute top-1/2 right-2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-gold text-[#0C0B0D] shadow-[0_6px_18px_-6px_rgba(201,164,106,.9)] transition-all duration-300", edge.r ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0")}>
        <span className="animate-[hov-nudge_1.4s_ease-in-out_infinite] text-lg leading-none">›</span>
      </button>
      {edge.w < 0.99 && (
        <span aria-hidden className="absolute inset-x-4 bottom-0 z-10 h-[2px] bg-hairline">
          <span className="absolute inset-y-0 rounded-full bg-gold transition-[left] duration-150" style={{ width: `${edge.w * 100}%`, left: `${edge.p * (1 - edge.w) * 100}%` }} />
        </span>
      )}
      <ol ref={list} onScroll={onScroll} className="hov-noscrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto py-2 pr-14 pl-4 md:justify-center-safe md:px-4" data-lenis-prevent data-no-arrows>
        {items.map((it, i) => (
          <li key={it.id} data-id={it.id} className="shrink-0">
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(it.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={cn("flex items-center gap-2 rounded-full min-h-10 px-3.5 py-2 text-[11px] tracking-[0.18em] uppercase transition-colors duration-300", active === it.id ? "bg-ink text-bg" : "text-muted hover:text-ink")}
            >
              <span className="font-mono text-[11px] opacity-60">{String(i + 1).padStart(2, "0")}</span>
              {it.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
