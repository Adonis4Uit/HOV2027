"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** Sticky chapter index under the header: jumps to each part of the sign page and follows the scroll. */
export function SignChapterNav({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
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
    <nav aria-label="chapters" className="sticky top-[var(--hov-header-h,64px)] z-30 border-b border-hairline bg-bg/85 backdrop-blur-xl">
      <ol className="hov-noscrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 py-2 md:justify-center">
        {items.map((it, i) => (
          <li key={it.id} className="shrink-0">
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
