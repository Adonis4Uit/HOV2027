"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** Sticky chapter index under the header: jumps to each part of the sign page and follows the scroll. */
export function SignChapterNav({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const list = useRef<HTMLOListElement>(null);
  const [edge, setEdge] = useState({ l: false, r: true });
  const onScroll = () => {
    const el = list.current;
    if (el) setEdge({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
  };
  // Keep the active chapter in view on phones.
  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);
  useEffect(onScroll, []);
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
    <nav aria-label="chapters" data-no-hint className="sticky top-[var(--hov-header-h,64px)] z-30 border-b border-hairline bg-bg/95 backdrop-blur-xl">
      <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-bg to-transparent transition-opacity md:hidden", edge.l ? "opacity-100" : "opacity-0")} />
      <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 right-0 z-10 flex w-14 items-center justify-end bg-gradient-to-l from-bg via-bg/80 to-transparent pr-2 text-gold transition-opacity md:hidden", edge.r ? "opacity-100" : "opacity-0")}>
        <span className="animate-[hov-nudge_1.6s_ease-in-out_infinite]">›</span>
      </span>
      <ol ref={list} onScroll={onScroll} className="hov-noscrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 py-2 md:justify-center" data-lenis-prevent>
        {items.map((it, i) => (
          <li key={it.id} data-id={it.id} className="shrink-0">
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(it.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={cn("flex items-center gap-2 rounded-full px-3.5 py-2 text-[10px] tracking-[0.22em] uppercase transition-colors duration-300", active === it.id ? "bg-ink text-bg" : "text-muted hover:text-ink")}
            >
              <span className="font-mono text-[9px] opacity-60">0{i + 1}</span>
              {it.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
