"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * Every horizontal strip of the site (sign rails, chips, galleries, carousels) tells the visitor it
 * scrolls: soft fading edges where more is hidden, and a short "peek" (slide a little and back) the
 * first time it comes into view. Works on any element that overflows sideways; opt out with
 * data-no-hint.
 */
const GRABBED = new WeakSet<HTMLElement>();

export function ScrollHints() {
  const path = usePathname();
  useEffect(() => {
    const seen = new WeakSet<Element>();
    const tracked = new Set<HTMLElement>();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mark = (el: HTMLElement) => {
      const start = el.scrollLeft <= 4;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      el.toggleAttribute("data-at-start", start);
      el.toggleAttribute("data-at-end", end);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (!e.isIntersecting || seen.has(el) || reduce) continue;
          seen.add(el);
          if (el.scrollLeft > 4) continue;
          // The peek: a little slide to the right, then back.
          setTimeout(() => {
            el.scrollTo({ left: Math.min(72, el.scrollWidth - el.clientWidth), behavior: "smooth" });
            setTimeout(() => el.scrollTo({ left: 0, behavior: "smooth" }), 650);
          }, 350);
        }
      },
      { threshold: 0.6 },
    );
    // With a mouse, a strip can be dragged sideways like on a phone (a drag never counts as a click).
    const grab = (el: HTMLElement) => {
      if (GRABBED.has(el) || el.hasAttribute("data-own-drag")) return;
      GRABBED.add(el);
      let start = 0;
      let from = 0;
      let down = false;
      let moved = false;
      el.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        down = true;
        moved = false;
        start = e.clientX;
        from = el.scrollLeft;
      });
      el.addEventListener("pointermove", (e) => {
        if (!down) return;
        const dx = e.clientX - start;
        if (!moved && Math.abs(dx) > 6) {
          moved = true;
          el.style.scrollBehavior = "auto";
          el.style.cursor = "grabbing";
          el.setPointerCapture(e.pointerId);
        }
        if (moved) el.scrollLeft = from - dx;
      });
      const end = () => {
        down = false;
        el.style.scrollBehavior = "";
        el.style.cursor = "";
      };
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
      el.addEventListener("click", (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      }, true);
      el.addEventListener("dragstart", (e) => moved && e.preventDefault());
    };
    const scan = () => {
      document.querySelectorAll<HTMLElement>("main *, nav *").forEach((el) => {
        if (tracked.has(el) || el.closest("[data-no-hint]")) return;
        const ox = getComputedStyle(el).overflowX;
        if ((ox !== "auto" && ox !== "scroll") || el.scrollWidth <= el.clientWidth + 8 || el.clientHeight < 24) return;
        tracked.add(el);
        el.setAttribute("data-hscroll", "");
        // A strip that holds the current choice opens on it, not on its first item.
        const cur = el.querySelector<HTMLElement>('[aria-current="page"],[aria-current="true"],[aria-selected="true"],[data-active="true"]');
        if (cur && el.scrollLeft <= 4) {
          const r = cur.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          // Only when it is hidden: it then opens at the strip's own left padding, never cut at the edge.
          if (r.right > box.right - 8 || r.left < box.left) {
            const pad = parseFloat(getComputedStyle(el).paddingLeft) || 16;
            el.scrollLeft += r.left - box.left - pad;
            seen.add(el);
          }
        }
        mark(el);
        el.addEventListener("scroll", () => mark(el), { passive: true });
        grab(el);
        io.observe(el);
      });
    };
    const t1 = setTimeout(scan, 400);
    const t2 = setTimeout(scan, 2000);
    const onResize = () => tracked.forEach(mark);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", onResize);
      io.disconnect();
      tracked.forEach((el) => el.removeAttribute("data-hscroll"));
    };
  }, [path]);
  return <StripArrows path={path} />;
}

/**
 * With a mouse, any sideways strip shows two round arrows at its edges while the pointer is over it
 * (strips with their own arrows opt out with data-no-arrows). One overlay for the whole site.
 */
function StripArrows({ path }: { path: string }) {
  const [box, setBox] = useState<{ el: HTMLElement; r: DOMRect; start: boolean; end: boolean } | null>(null);
  const hide = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const show = (el: HTMLElement) => {
      window.clearTimeout(hide.current);
      const r = el.getBoundingClientRect();
      setBox({ el, r, start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = e.target as Element;
      if (t.closest("[data-strip-arrow]")) return window.clearTimeout(hide.current);
      const el = t.closest<HTMLElement>("[data-hscroll]");
      if (el && !el.closest("[data-no-arrows]") && el.scrollWidth > el.clientWidth + 8 && el.clientHeight >= 32) show(el);
      else {
        window.clearTimeout(hide.current);
        hide.current = window.setTimeout(() => setBox(null), 250);
      }
    };
    const refresh = () => setBox((b) => (b && document.contains(b.el) ? { el: b.el, r: b.el.getBoundingClientRect(), start: b.el.scrollLeft <= 4, end: b.el.scrollLeft + b.el.clientWidth >= b.el.scrollWidth - 4 } : null));
    document.addEventListener("pointerover", over);
    window.addEventListener("scroll", refresh, { passive: true, capture: true });
    window.addEventListener("resize", refresh);
    return () => {
      document.removeEventListener("pointerover", over);
      window.removeEventListener("scroll", refresh, { capture: true });
      window.removeEventListener("resize", refresh);
    };
  }, []);
  useEffect(() => setBox(null), [path]);
  if (!box) return null;
  const top = box.r.top + box.r.height / 2 - 20;
  const btn = (dir: 1 | -1) => (
    <button
      key={dir}
      type="button"
      data-strip-arrow
      aria-label={dir > 0 ? "→" : "←"}
      onClick={() => box.el.scrollBy({ left: dir * box.el.clientWidth * 0.7, behavior: "smooth" })}
      className="fixed z-[46] flex h-10 w-10 animate-[hov-fade-in_.25s_both] items-center justify-center rounded-full border border-hairline bg-bg text-ink shadow-[0_8px_24px_-10px_rgba(0,0,0,.4)] transition-[transform,border-color,opacity] duration-300 hover:scale-110 hover:border-gold hover:text-gold"
      style={{ top, left: dir > 0 ? Math.min(window.innerWidth - 52, box.r.right - 24) : Math.max(8, box.r.left - 16), opacity: (dir > 0 ? box.end : box.start) ? 0 : 1, pointerEvents: (dir > 0 ? box.end : box.start) ? "none" : "auto" }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{dir > 0 ? <path d="M5 12h14M13 6l6 6-6 6" /> : <path d="M19 12H5M11 6l-6 6 6 6" />}</svg>
    </button>
  );
  return (
    <>
      {btn(-1)}
      {btn(1)}
    </>
  );
}
