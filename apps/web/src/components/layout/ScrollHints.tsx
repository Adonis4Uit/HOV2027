"use client";
import { useEffect } from "react";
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
      if (GRABBED.has(el)) return;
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
          if (r.right > box.right - 8 || r.left < box.left) {
            el.scrollLeft += r.left - box.left - (box.width - r.width) / 2;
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
  return null;
}
