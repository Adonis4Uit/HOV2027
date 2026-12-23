"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";

const WAITING = "[data-reveal]:not([data-in]), [data-stagger]:not([data-in])";
const boxOf = (el: Element) => (el.matches('[data-reveal="curtain"], [data-reveal="mask"]') && el.parentElement) || el;
const numbered = (el: Element) => {
  if (!el.hasAttribute("data-stagger")) return;
  Array.from(el.children).forEach((c, i) => { const st = (c as HTMLElement).style; if (!st.getPropertyValue("--i")) st.setProperty("--i", String(i)); });
};
/** Marks as present, without movement, everything on the screen or above it. */
function settle() {
  const vh = innerHeight, now = Array.from(document.querySelectorAll(WAITING)).filter((el) => boxOf(el).getBoundingClientRect().top < vh * 0.98);
  for (const el of now) { numbered(el); el.setAttribute("data-in", "now"); }
}

/**
 * One client island for the site's motion: scroll reveals ([data-reveal], [data-stagger]),
 * scroll parallax ([data-parallax="0.15"]), magnetic buttons ([data-magnetic]) and the
 * custom cursor (links grow it; [data-cursor="view"] shows a label). Reduced motion and
 * touch screens get the plain site.
 */
export function MotionRoot({ viewLabel, cursor: withCursor = true }: { viewLabel: string; /** The dot with the ring (off when another pointer is chosen). */ cursor?: boolean }) {
  const pathname = usePathname();
  const cursor = useRef<HTMLDivElement>(null);
  const [fine, setFine] = useState(false);

  // What is already on screen stays as it is: marked before the first paint of the page, so nothing that was seen (or is
  // about to be) turns invisible and comes back. Only what is met later, while scrolling, enters with its movement.
  const seen = useRef(0);
  useLayoutEffect(() => {
    const html = document.documentElement;
    seen.current = performance.now();
    settle();
    html.classList.add("js");
  }, [pathname]);

  // Reveals and parallax, re-scanned on every navigation.
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Curtain and mask reveals hide their element with clip-path, and Chrome measures an
    // observed element *after* its own clip-path: a fully clipped element never intersects.
    // So those are watched through their parent, which is never clipped.
    const waiting = new Map<Element, Element[]>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          for (const el of waiting.get(e.target) ?? []) el.setAttribute("data-in", "1");
          waiting.delete(e.target);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0 },
    );
    const scan = () => {
      document.querySelectorAll(WAITING).forEach((el) => {
        numbered(el);
        if (reduced) return el.setAttribute("data-in", "now");
        const target = boxOf(el);
        const list = waiting.get(target) ?? [];
        if (!list.includes(el)) list.push(el);
        if (!waiting.has(target)) {
          waiting.set(target, list);
          io.observe(target);
        }
      });
    };
    scan();
    let pending = 0;
    const mo = new MutationObserver(() => {
      // Parts that land with the page (or right after) are simply there; the later ones enter as they are met.
      if (performance.now() - seen.current < 1500) settle();
      clearTimeout(pending);
      pending = window.setTimeout(scan, 120);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    let raf = 0;
    const layers = () => Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]"));
    let items = layers();
    const tick = () => {
      const vh = innerHeight;
      for (const el of items) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const speed = Number(el.dataset.parallax) || 0.12;
        const offset = (r.top + r.height / 2 - vh / 2) * -speed;
        el.style.translate = `0 ${offset.toFixed(1)}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    if (!reduced) {
      raf = requestAnimationFrame(tick);
      const refresh = setInterval(() => (items = layers()), 1500);
      return () => {
        clearTimeout(pending);
        io.disconnect();
        mo.disconnect();
        cancelAnimationFrame(raf);
        clearInterval(refresh);
      };
    }
    return () => {
      clearTimeout(pending);
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  // What moves for ever, but is far from the screen, rests: it frees the video memory of phones (a full one makes pages blink).
  useEffect(() => {
    const watched = new Set<Element>();
    const io = new IntersectionObserver((es) => { for (const e of es) e.target.toggleAttribute("data-rest", !e.isIntersecting); }, { rootMargin: "420px 200px" });
    const look = () => {
      for (const el of watched) if (!el.isConnected) { io.unobserve(el); watched.delete(el); }
      for (const a of document.getAnimations?.() ?? []) {
        const ef = a.effect as KeyframeEffect | null, el = ef?.target;
        // Shapes inside a drawing and things fixed on the screen are left alone.
        if (!el || watched.has(el) || ef.getTiming().iterations !== Infinity || !(el instanceof HTMLElement || el instanceof SVGSVGElement) || !(a instanceof CSSAnimation)) continue;
        watched.add(el); io.observe(el);
      }
    };
    const first = setTimeout(look, 900), again = setInterval(look, 4000);
    return () => { clearTimeout(first); clearInterval(again); io.disconnect(); for (const el of watched) el.removeAttribute("data-rest"); };
  }, [pathname]);

  // Cursor and magnetic buttons: fine pointers only.
  useEffect(() => {
    const ok = withCursor && matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    setFine(ok);
    if (!ok) return;
    document.documentElement.classList.add("hov-cursor-on");
    const p = { x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2 };
    let raf = 0;
    const move = (e: PointerEvent) => {
      p.x = e.clientX;
      p.y = e.clientY;
      const t = e.target as HTMLElement | null;
      const el = cursor.current;
      if (!el || !t) return;
      const view = t.closest<HTMLElement>("[data-cursor]");
      el.dataset.state = view ? "view" : t.closest("a, button, [role=option], label") ? "link" : "";
      const label = el.querySelector(".hov-cursor__label");
      if (label) label.textContent = view?.dataset.cursor === "view" ? viewLabel : (view?.dataset.cursor ?? "");

      const mag = t.closest<HTMLElement>("[data-magnetic]");
      document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((m) => {
        if (m !== mag) m.style.transform = "";
      });
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.3;
        mag.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      }
    };
    const loop = () => {
      p.rx += (p.x - p.rx) * 0.16;
      p.ry += (p.y - p.ry) * 0.16;
      const el = cursor.current;
      if (el) {
        (el.children[0] as HTMLElement).style.transform = `translate(${p.x}px, ${p.y}px)`;
        (el.children[1] as HTMLElement).style.transform = `translate(${p.rx}px, ${p.ry}px)`;
      }
      raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", move);
    raf = requestAnimationFrame(loop);
    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("hov-cursor-on");
    };
  }, [viewLabel, withCursor]);

  if (!fine) return null;
  return (
    <div ref={cursor} className="hov-cursor" aria-hidden>
      <div className="hov-cursor__dot" />
      <div className="hov-cursor__ring">
        <span className="hov-cursor__label" />
      </div>
    </div>
  );
}
