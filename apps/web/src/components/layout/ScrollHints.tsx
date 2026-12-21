"use client";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { usePathname } from "@/i18n/navigation";

/**
 * Every horizontal strip of the site (sign rails, chips, galleries, carousels) tells the visitor it
 * scrolls: soft fading edges where more is hidden, and a short "peek" (slide a little and back) the
 * first time it comes into view. Works on any element that overflows sideways; opt out with
 * data-no-hint.
 */
const GRABBED = new WeakSet<HTMLElement>();

/**
 * A strip counts as «at the end» when it can't scroll further OR its last item is already in view (at most 48 px of it
 * hidden): on phones a strip often stops a few pixels before its real end, and the arrow must not cover the last item.
 */
export function atEnd(el: HTMLElement) {
  if (el.scrollWidth <= el.clientWidth + 8) return true;
  if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 24) return true;
  // The items may sit inside one wrapper (nav > ul > li): go down to the element that holds them.
  let host: Element = el;
  while (host.children.length === 1 && host.firstElementChild) host = host.firstElementChild;
  let last = host.lastElementChild as HTMLElement | null;
  while (last && last.getBoundingClientRect().width < 2) last = last.previousElementSibling as HTMLElement | null;
  if (!last || el.scrollLeft <= 4) return false;
  return last.getBoundingClientRect().right <= el.getBoundingClientRect().right + 48;
}

type Opts = { fades?: boolean; peek?: boolean; swipe?: boolean; arrows?: boolean; cue?: boolean; cueFloat?: boolean };
/** Site and HOV APP: the switches come from Admin › Features (group «Site»). */
export function ScrollHints() {
  const o = { fades: useFeature("scrollFades"), peek: useFeature("scrollPeek"), swipe: useFeature("scrollSwipe"), arrows: useFeature("scrollArrows"), cue: useFeature("scrollCue"), cueFloat: useFeature("scrollCueFloat") };
  return <ScrollHintsCore {...o} />;
}
/** Admin (no site context): everything on. */
export function ScrollHintsCore({ fades = true, peek = true, swipe = true, arrows = true, cue = false, cueFloat = false }: Opts) {
  const path = usePathname();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-hfade-off", !fades);
  }, [fades]);
  useEffect(() => {
    const seen = new WeakSet<Element>();
    const tracked = new Set<HTMLElement>();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const mark = (el: HTMLElement) => {
      const start = el.scrollLeft <= 4;
      const end = atEnd(el);
      el.toggleAttribute("data-at-start", start);
      el.toggleAttribute("data-at-end", end);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (!e.isIntersecting || seen.has(el)) continue;
          seen.add(el);
          if (el.scrollLeft > 4) continue;
          if (swipe && coarse && !el.hasAttribute("data-at-end")) window.dispatchEvent(new CustomEvent("hov:strip", { detail: el }));
          if (reduce || !peek) continue;
          // The peek: a little slide to the right, then back.
          setTimeout(() => {
            const far = Math.min(coarse ? 110 : 72, el.scrollWidth - el.clientWidth);
            el.scrollTo({ left: far, behavior: "smooth" });
            setTimeout(() => el.scrollLeft < far + 4 && el.scrollTo({ left: 0, behavior: "smooth" }), 700);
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
      document.querySelectorAll<HTMLElement>("main *, nav *, [role=dialog] *, [data-scroll-root] *, .hov-scroll-x").forEach((el) => {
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
        el.addEventListener("scrollend", () => mark(el), { passive: true });
        grab(el);
        io.observe(el);
      });
    };
    const t1 = setTimeout(scan, 400);
    const t2 = setTimeout(scan, 2000);
    // New strips (tabs, sheets, lists loaded later) are picked up too.
    let deb: number | undefined;
    const mo = new MutationObserver(() => { window.clearTimeout(deb); deb = window.setTimeout(scan, 450); });
    mo.observe(document.body, { childList: true, subtree: true });
    const onResize = () => { tracked.forEach(mark); scan(); };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.clearTimeout(deb);
      mo.disconnect();
      window.removeEventListener("resize", onResize);
      io.disconnect();
      tracked.forEach((el) => el.removeAttribute("data-hscroll"));
    };
  }, [path, peek, swipe]);
  return (
    <>
      {arrows && <StripArrows path={path} />}
      {swipe && <SwipeTag path={path} />}
      {cue && (cueFloat ? <EdgeCues path={path} /> : <StripCues path={path} />)}
    </>
  );
}

/** Phones: the first time a strip shows, a small «swipe» label with a moving arrow sits on its right edge, then goes. */
function SwipeTag({ path }: { path: string }) {
  const l = useLocale();
  const word = l === "pl" ? "Przesuń" : l === "it" ? "Scorri" : "Swipe";
  const [tag, setTag] = useState<{ el: HTMLElement; r: DOMRect } | null>(null);
  const shown = useRef(0);
  useEffect(() => {
    let t: number | undefined;
    const on = (e: Event) => {
      const el = (e as CustomEvent<HTMLElement>).detail;
      if (!el || shown.current >= 3 || el.clientHeight < 28) return;
      shown.current++;
      setTag({ el, r: el.getBoundingClientRect() });
      const off = () => setTag((x) => (x?.el === el ? null : x));
      el.addEventListener("scroll", off, { once: true, passive: true });
      window.clearTimeout(t);
      t = window.setTimeout(off, 2800);
    };
    const away = () => setTag(null);
    window.addEventListener("hov:strip", on);
    window.addEventListener("scroll", away, { passive: true });
    return () => { window.removeEventListener("hov:strip", on); window.removeEventListener("scroll", away); window.clearTimeout(t); };
  }, []);
  useEffect(() => { shown.current = 0; setTag(null); }, [path]);
  if (!tag) return null;
  const top = tag.r.top + tag.r.height / 2 - 15;
  return (
    <span aria-hidden className="pointer-events-none fixed z-[46] flex h-[30px] animate-[hov-fade-in_.3s_both] items-center gap-1.5 rounded-full bg-ink/85 px-3 text-[11px] font-medium tracking-[0.08em] whitespace-nowrap text-bg shadow-[0_8px_24px_-10px_rgba(0,0,0,.5)] backdrop-blur" style={{ top, right: Math.max(10, window.innerWidth - tag.r.right + 10) }}>
      {word}
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 animate-[hov-nudge_1s_ease-in-out_infinite]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </span>
  );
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
      setBox({ el, r, start: el.scrollLeft <= 4, end: atEnd(el) });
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
    const refresh = () => setBox((b) => (b && document.contains(b.el) ? { el: b.el, r: b.el.getBoundingClientRect(), start: b.el.scrollLeft <= 4, end: atEnd(b.el) } : null));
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
      style={{ top, left: dir > 0 ? Math.min(window.innerWidth - 52, box.r.right - 24) : Math.max(8, box.r.left - 16), opacity: (dir > 0 ? box.end : box.start) ? 0 : 1, visibility: (dir > 0 ? box.end : box.start) ? "hidden" : "visible", animation: (dir > 0 ? box.end : box.start) ? "none" : undefined, pointerEvents: (dir > 0 ? box.end : box.start) ? "none" : "auto" }}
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

/**
 * Phones: a small round arrow that pulses at the right edge of every strip on screen until the strip
 * reaches its end, so it is always clear that more is hidden. Tapping it scrolls the strip.
 */
function EdgeCues({ path }: { path: string }) {
  const [list, setList] = useState<{ el: HTMLElement; top: number; right: number }[]>([]);
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const vh = window.innerHeight;
      const out: { el: HTMLElement; top: number; right: number }[] = [];
      document.querySelectorAll<HTMLElement>("[data-hscroll]").forEach((el) => {
        if (atEnd(el)) return;
        if (out.length >= 6 || el.closest("[data-no-cue],[data-no-hint],[role=dialog][aria-hidden=true]")) return;
        if (el.clientHeight < 36 || el.scrollWidth <= el.clientWidth + 8) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 60 || r.top > vh - 60 || r.width < 120) return;
        out.push({ el, top: r.top + r.height / 2 - 14, right: Math.max(6, window.innerWidth - r.right + 6) });
      });
      setList(out);
    };
    const q = () => { if (!raf) raf = requestAnimationFrame(calc); };
    const t = window.setInterval(q, 1200);
    q();
    window.addEventListener("scroll", q, { passive: true, capture: true });
    window.addEventListener("resize", q);
    return () => { window.clearInterval(t); cancelAnimationFrame(raf); window.removeEventListener("scroll", q, { capture: true }); window.removeEventListener("resize", q); };
  }, [path]);
  return (
    <>
      {list.map((c, i) => (
        <button
          key={i}
          type="button"
          aria-hidden
          tabIndex={-1}
          onClick={() => c.el.scrollBy({ left: c.el.clientWidth * 0.7, behavior: "smooth" })}
          className="hov-edge-cue fixed z-[45] flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white shadow-[0_6px_18px_-6px_rgba(0,0,0,.6)] backdrop-blur"
          style={{ top: c.top, right: c.right }}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      ))}
    </>
  );
}

/**
 * Phones (default): the round arrow is placed next to each strip in the page itself (a sibling of the strip), so it moves
 * with the page while scrolling — no recalculation, no jumping. It hides when the strip reaches its end.
 */
function StripCues({ path }: { path: string }) {
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return;
    const made = new Map<HTMLElement, { cue: HTMLButtonElement; host: HTMLElement; was: string | null }>();
    const place = (el: HTMLElement, c: { cue: HTMLButtonElement; host: HTMLElement }) => {
      // Offsets from the strip's own parent, which is the cue's containing block.
      const top = el.offsetTop + el.offsetHeight / 2 - 14;
      const right = Math.max(6, c.host.clientWidth - (el.offsetLeft + el.offsetWidth) + 6);
      c.cue.style.top = `${top}px`;
      c.cue.style.right = `${right}px`;
      // At the end (last item in view) or nothing to scroll: hidden; it comes back when the strip goes left again.
      const end = atEnd(el);
      // The pulse animation keeps opacity at 1 (an animation beats the inline style): it is stopped while hidden.
      c.cue.style.animation = end ? "none" : "";
      c.cue.style.opacity = end ? "0" : "1";
      c.cue.style.visibility = end ? "hidden" : "visible";
      c.cue.style.pointerEvents = end ? "none" : "auto";
    };
    const scan = () => {
      document.querySelectorAll<HTMLElement>("[data-hscroll]").forEach((el) => {
        if (made.has(el) || el.closest("[data-no-cue],[data-no-hint]") || el.clientHeight < 36 || el.clientWidth < 120) return;
        const host = el.parentElement;
        if (!host) return;
        const cs = getComputedStyle(host);
        if (cs.display === "contents") return;
        const was = cs.position === "static" ? host.style.position : null;
        if (cs.position === "static") host.style.position = "relative";
        const cue = document.createElement("button");
        cue.type = "button";
        cue.tabIndex = -1;
        cue.setAttribute("aria-hidden", "true");
        cue.className = "hov-edge-cue absolute z-[5] flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white shadow-[0_6px_18px_-6px_rgba(0,0,0,.6)] backdrop-blur transition-[opacity,visibility] duration-300";
        cue.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
        cue.addEventListener("click", () => el.scrollBy({ left: el.clientWidth * 0.7, behavior: "smooth" }));
        el.after(cue);
        const c = { cue, host, was };
        made.set(el, c);
        place(el, c);
        el.addEventListener("scroll", () => place(el, c), { passive: true });
        el.addEventListener("scrollend", () => place(el, c), { passive: true });
      });
    };
    const t1 = window.setTimeout(scan, 700);
    const t2 = window.setTimeout(scan, 2300);
    let deb: number | undefined;
    const mo = new MutationObserver(() => { window.clearTimeout(deb); deb = window.setTimeout(scan, 600); });
    mo.observe(document.body, { childList: true, subtree: true });
    const re = () => made.forEach((c, el) => (document.contains(el) ? place(el, c) : (c.cue.remove(), made.delete(el))));
    window.addEventListener("resize", re);
    return () => {
      window.clearTimeout(t1); window.clearTimeout(t2); window.clearTimeout(deb);
      mo.disconnect();
      window.removeEventListener("resize", re);
      made.forEach((c) => { c.cue.remove(); if (c.was !== null) c.host.style.position = c.was; });
    };
  }, [path]);
  return null;
}
