"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { FloatDock as Dock } from "@/lib/settings";

/**
 * Two floating buttons on the right, on every device (Admin › Sections › Floating buttons):
 *  - back to top, with a gold ring that fills as the page scrolls;
 *  - the Venus orb ♀: it opens a fan of spheres to the left, one per destination, like planets in orbit.
 */
export function FloatDock({ dock, labels }: { dock: Dock; labels: { top: string; menu: string; close: string } }) {
  const locale = useLocale() as "pl" | "en" | "it";
  const path = usePathname();
  const [p, setP] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? window.scrollY / max : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  if (!dock.top && !dock.orbit) return null;
  const showTop = dock.top && p > 0.06;
  const items = dock.items.filter((x) => !x.hidden);
  const n = items.length;
  const layout = dock.layout ?? "rise";
  const C = 2 * Math.PI * 19;

  return (
    <>
      {open && <button type="button" aria-label={labels.close} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] animate-[hov-fade-in_0.4s_both] bg-[radial-gradient(circle_at_100%_100%,rgba(12,11,13,0.55),rgba(12,11,13,0.15)_45%,transparent_70%)]" />}
      <div className="hov-dock pointer-events-none fixed right-4 z-[56] flex flex-col items-center gap-3 md:right-6">
        {dock.top && (
          <button
            type="button"
            aria-label={labels.top}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className={cn("group pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full bg-bg/80 text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-500", showTop && !open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}
          >
            <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth="1.5" />
              <circle cx="22" cy="22" r="19" fill="none" stroke="var(--color-gold)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p)} />
            </svg>
            <span className="relative text-lg leading-none transition-transform duration-300 group-hover:-translate-y-0.5">↑</span>
          </button>
        )}
        {dock.orbit && (
          <div className="pointer-events-auto relative h-14 w-14">
            {/* The spheres, on a quarter circle from the left to straight up. */}
            {items.map((it, i) => {
              // rise: a chain of planets on a gentle curve; column: straight up; arc: a quarter circle to the left.
              const step = n > 8 ? 44 : 48;
              let y = -(i + 1) * step - 4;
              let x = layout === "column" ? 0 : -Math.sin(((i + 1) / (n + 1)) * Math.PI) * 30;
              if (layout === "arc") {
                const r = Math.max(110, n * 22);
                const a = (Math.PI / 2) * (n === 1 ? 0.5 : i / (n - 1));
                x = -Math.sin(a) * r;
                y = -Math.cos(a) * r;
              }
              return (
                <Link
                  key={`${it.href}-${i}`}
                  href={it.href}
                  tabIndex={open ? 0 : -1}
                  aria-hidden={!open}
                  className={cn("group absolute top-1/2 left-1/2 -mt-[19px] -ml-[19px] flex h-[38px] w-[38px] items-center justify-center rounded-full transition-all ease-[cubic-bezier(.2,.9,.25,1.25)]", open ? "opacity-100" : "pointer-events-none opacity-0")}
                  style={{ transform: open ? `translate(${x}px, ${y}px) scale(1)` : "translate(0,0) scale(0.3)", transitionDuration: "600ms", transitionDelay: open ? `${i * 50}ms` : `${(n - i) * 25}ms` }}
                >
                  <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_28%,#F3E3BC,#C9A46A_40%,#6E2340_100%)] shadow-[0_10px_24px_-8px_rgba(110,35,64,0.7),inset_0_-5px_10px_rgba(0,0,0,0.25)] transition-transform duration-500 group-hover:scale-110" />
                  <span className="absolute inset-[3px] rounded-full border border-white/25" />
                  <NavIcon name={/^https?:/.test(it.icon) ? undefined : it.icon || "star"} url={/^https?:/.test(it.icon) ? it.icon : undefined} className="relative h-4 w-4 text-[#0C0B0D]" />
                  <span
                    className={cn(dock.labels === false && "hidden", "pointer-events-none absolute top-1/2 right-[calc(100%+8px)] -translate-y-1/2 rounded-full bg-[#0C0B0D]/90 px-2.5 py-[3px] text-[8.5px] tracking-[0.16em] whitespace-nowrap text-[#EDE6DA] uppercase shadow-lg backdrop-blur transition-all duration-500", open ? "translate-x-0 opacity-100" : "translate-x-2 opacity-0")}
                    style={{ transitionDelay: open ? `${180 + i * 50}ms` : "0ms" }}
                  >
                    {it.label[locale] || it.label.en}
                  </span>
                </Link>
              );
            })}
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? labels.close : labels.menu}
              onClick={() => setOpen((o) => !o)}
              className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0C0B0D] text-[#C9A46A] shadow-[0_16px_40px_-14px_rgba(0,0,0,0.8)] ring-1 ring-[#C9A46A]/40 transition-transform duration-500 hover:scale-105"
            >
              <span aria-hidden className={cn("absolute inset-[-6px] rounded-full border border-dashed border-[#C9A46A]/40", open ? "animate-[hov-spin_6s_linear_infinite]" : "animate-[hov-spin_24s_linear_infinite]")} />
              {!open && <span aria-hidden className="absolute inset-0 animate-[hov-pulse_3s_ease-in-out_infinite] rounded-full bg-[#C9A46A]/20" />}
              <span className={cn("relative font-display text-2xl leading-none transition-transform duration-500", open && "rotate-[135deg]")}>{open ? "+" : "♀"}</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
