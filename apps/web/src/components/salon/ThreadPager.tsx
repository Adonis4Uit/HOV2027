"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * A room's threads, a few per page: numbered pages with previous / next, the list slides in from the
 * side you are going to, and the page is kept in the address (?p=) so a reload or a link lands on it.
 */
export function ThreadPager({ items, per = 5, labels }: { items: React.ReactNode[]; per?: number; labels: { prev: string; next: string; page: string } }) {
  const pages = Math.max(1, Math.ceil(items.length / per));
  const [page, setPage] = useState(1);
  const [dir, setDir] = useState<1 | -1>(1);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const p = Number(new URLSearchParams(location.search).get("p"));
    if (p > 1 && p <= pages) setPage(p);
  }, [pages]);
  const go = (p: number) => {
    if (p < 1 || p > pages || p === page) return;
    setDir(p > page ? 1 : -1);
    setPage(p);
    const u = new URL(location.href);
    if (p > 1) u.searchParams.set("p", String(p));
    else u.searchParams.delete("p");
    history.replaceState(history.state, "", u);
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 80) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const shown = items.slice((page - 1) * per, page * per);
  // Page numbers with gaps: 1 … 4 5 6 … 12
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <div ref={top} className="scroll-mt-[calc(var(--hov-header-h)+24px)]">
      <ul key={page} className="space-y-3">
        {shown.map((node, i) => (
          <li key={i} style={{ animation: `${dir > 0 ? "hov-pager-next" : "hov-pager-prev"} .65s cubic-bezier(.2,.8,.2,1) ${i * 60}ms both` }}>{node}</li>
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label={labels.page.replace("{n}", String(page)).replace("{total}", String(pages))} className="mt-10 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go(page - 1)} disabled={page === 1} aria-label={labels.prev} className="group flex h-11 items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase transition-all hover:border-gold disabled:pointer-events-none disabled:opacity-30">
              <span className="transition-transform group-hover:-translate-x-1">←</span><span className="hidden sm:inline">{labels.prev}</span>
            </button>
            {nums.map((n, i) => (
              <span key={n} className="flex items-center gap-2">
                {i > 0 && n - nums[i - 1]! > 1 && <span className="text-muted">…</span>}
                <button
                  type="button"
                  onClick={() => go(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={cn("relative h-11 w-11 rounded-full font-display text-lg transition-all duration-300", n === page ? "scale-110 bg-ink text-bg shadow-[0_10px_30px_-12px_rgba(0,0,0,.6)]" : "border border-hairline hover:border-gold hover:text-gold")}
                >
                  {n}
                  {n === page && <span aria-hidden className="absolute -inset-1 animate-[hov-fade-in_.5s_both] rounded-full border border-gold/60" />}
                </button>
              </span>
            ))}
            <button type="button" onClick={() => go(page + 1)} disabled={page === pages} aria-label={labels.next} className="group flex h-11 items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase transition-all hover:border-gold disabled:pointer-events-none disabled:opacity-30">
              <span className="hidden sm:inline">{labels.next}</span><span className="transition-transform group-hover:translate-x-1">→</span>
            </button>
          </div>
          <p className="font-mono text-[11px] tracking-[0.16em] text-muted uppercase">{labels.page.replace("{n}", String(page)).replace("{total}", String(pages))}</p>
          <span aria-hidden className="h-px w-40 overflow-hidden bg-hairline"><span className="block h-full bg-gold transition-all duration-500" style={{ width: `${(page / pages) * 100}%` }} /></span>
        </nav>
      )}
    </div>
  );
}
