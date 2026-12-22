"use client";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { NavIcon } from "@/components/icons/NavIcon";
import { Icon, ICON_NAMES, type IconName } from "@/components/icons/Icon";
import { SHAPE_CLIP, SPEED, SPHERE_SETS, TRIGGERS, type Trigger, type TriggerAnim } from "@/lib/dock-styles";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DOCK_SPACING } from "@/lib/dock-spacing";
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
  // Admin preview: ?dock=open opens the fan right away.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("dock") === "open") setTimeout(() => setOpen(true), 600);
  }, []);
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
  const sp = SPHERE_SETS.find((x) => x.id === dock.sphereSet) ?? SPHERE_SETS[0]!;
  const base = TRIGGERS.find((x) => x.id === dock.trigger?.preset) ?? TRIGGERS[0]!;
  const tg = { ...base, shape: (dock.trigger?.shape as Trigger["shape"]) || base.shape, anim: (dock.trigger?.anim as TriggerAnim) || base.anim, icon: dock.trigger?.icon || base.icon };
  const speed = SPEED[dock.trigger?.speed ?? "normal"] ?? 1;
  const oa = dock.openAnim ?? "spring";
  const ease = oa === "spring" ? "cubic-bezier(.2,.9,.25,1.25)" : oa === "fade" ? "ease-out" : oa === "zoom" ? "cubic-bezier(.16,1,.3,1)" : "cubic-bezier(.34,1.56,.64,1)";
  const centre = (cls: string) => /^https?:/.test(tg.icon) ? <NavIcon url={tg.icon} className={cls} /> : (ICON_NAMES as string[]).includes(tg.icon) ? <Icon name={tg.icon as IconName} className={cls} /> : <span className="font-display text-2xl leading-none">{tg.icon}</span>;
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
          <div data-tour="dock" className="pointer-events-auto relative h-14 w-14">
            {/* The spheres, on a quarter circle from the left to straight up. */}
            {items.map((it, i) => {
              // rise: a chain of planets on a gentle curve; column: straight up; arc: a quarter circle to the left.
              const auto = DOCK_SPACING[layout];
              const gap = dock.gap || auto.gap;
              const step = dock.spacing || (n > 10 ? auto.spacing - 4 : auto.spacing);
              // Centre of the button (28) + gap + half a sphere (19), then one step per sphere.
              let y = -(28 + gap + 19) - i * step;
              let x = layout === "column" ? 0 : -Math.sin(((i + 1) / (n + 1)) * Math.PI) * (dock.curve || auto.curve);
              if (layout === "arc") {
                const r = Math.max(110 + gap, n * (step * 0.46)) + (dock.curve || 0);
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
                  className={cn("group absolute top-1/2 left-1/2 -mt-[19px] -ml-[19px] flex h-[38px] w-[38px] items-center justify-center rounded-full transition-all", open ? "opacity-100" : "pointer-events-none opacity-0")}
                  style={{ transitionTimingFunction: ease, transform: open ? `translate(${x}px, ${y}px) scale(1)` : oa === "fade" ? `translate(${x}px, ${y}px) scale(0.9)` : oa === "zoom" ? "translate(0,0) scale(0)" : "translate(0,0) scale(0.3)", transitionDuration: `${(oa === "fade" ? 350 : 600) * speed}ms`, transitionDelay: open ? `${i * (oa === "cascade" ? 90 : 50) * speed}ms` : `${(n - i) * 25}ms` }}
                >
                  {sp.img ? <Image src={sp.img} alt="" fill sizes="48px" className="scale-[1.25] object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover:scale-[1.4]" /> : <span className={cn("absolute inset-0 transition-transform duration-500 group-hover:scale-110", sp.shape === "circle" && "rounded-full", sp.shape === "square" && "rounded-[30%]")} style={{ background: sp.bg, boxShadow: sp.shape === "diamond" ? undefined : `${sp.shadow}, inset 0 -5px 10px rgba(0,0,0,0.2)`, clipPath: sp.shape === "diamond" ? SHAPE_CLIP.diamond : undefined, filter: sp.shape === "diamond" ? "drop-shadow(0 6px 10px rgba(0,0,0,.35))" : undefined, backdropFilter: sp.id === "glass" ? "blur(10px)" : undefined }} />}
                  <span className={cn("absolute inset-[3px] border", sp.shape === "circle" ? "rounded-full" : sp.shape === "square" ? "rounded-[28%]" : "hidden")} style={{ borderColor: sp.ring }} />
                  <span className="relative" style={{ color: sp.icon }}><NavIcon name={/^https?:/.test(it.icon) ? undefined : it.icon || "star"} url={/^https?:/.test(it.icon) ? it.icon : undefined} className="h-4 w-4" /></span>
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
              className="group relative flex h-14 w-14 items-center justify-center transition-transform duration-500 hover:scale-105"
              style={{ color: tg.fg }}
            >
              {/* The body: shape, colours and its idle animation (Admin › Menus › Fan menu). */}
              <span
                aria-hidden
                className={cn("absolute inset-0", tg.shape === "circle" && "rounded-full", tg.anim === "breathe" && !open && "animate-[hov-breathe_3s_ease-in-out_infinite]", tg.anim === "glow" && !open && "animate-[hov-glow_2.6s_ease-in-out_infinite]")}
                style={{ background: tg.bg, clipPath: SHAPE_CLIP[tg.shape], boxShadow: tg.shape === "circle" ? `0 16px 40px -14px rgba(0,0,0,0.8), 0 0 0 1px ${tg.ring}` : undefined, filter: tg.shape === "circle" ? undefined : "drop-shadow(0 12px 18px rgba(0,0,0,.45))", animationDuration: `${(tg.anim === "breathe" ? 3 : 2.6) * speed}s` }}
              />
              {tg.img && <Image src={tg.img} alt="" fill sizes="64px" className={cn("scale-[1.3] object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.45)]", tg.anim === "breathe" && !open && "animate-[hov-breathe_3s_ease-in-out_infinite]")} />}
              {(tg.anim === "spin" || tg.anim === "pulse" || tg.anim === "orbit") && <span aria-hidden className={cn("absolute inset-[-6px] rounded-full border border-dashed", open ? "animate-[hov-spin_6s_linear_infinite]" : "animate-[hov-spin_24s_linear_infinite]")} style={{ borderColor: tg.ring, animationDuration: `${(open ? 6 : tg.anim === "spin" ? 8 : 24) * speed}s` }} />}
              {tg.anim === "pulse" && !open && <span aria-hidden className="absolute inset-0 animate-[hov-pulse_3s_ease-in-out_infinite] rounded-full" style={{ background: tg.ring, animationDuration: `${3 * speed}s` }} />}
              {tg.anim === "orbit" && <span aria-hidden className="absolute inset-[-8px] animate-[hov-spin_4s_linear_infinite]" style={{ animationDuration: `${4 * speed}s` }}><span className="absolute top-0 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full" style={{ background: tg.fg, boxShadow: `0 0 8px ${tg.fg}` }} /></span>}
              <span className={cn("relative flex items-center justify-center transition-transform duration-500", open && "rotate-[135deg]")}>{open ? <span className="font-display text-2xl leading-none">+</span> : centre("h-6 w-6")}</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
