"use client";
import { useRef } from "react";

/**
 * The social ribbon's tap effect: the card that is opened pops forward with a gold ripple from the finger,
 * while the post opens (a new tab for networks, the Social page for the house's own posts).
 */
export function RibbonFx({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const fx = (e: React.PointerEvent) => {
    const a = (e.target as Element).closest<HTMLElement>(".hov-sb-card");
    if (!a || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = a.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "hov-sb-ripple";
    dot.style.left = `${e.clientX - r.left}px`;
    dot.style.top = `${e.clientY - r.top}px`;
    a.appendChild(dot);
    a.classList.remove("hov-sb-open");
    void a.offsetWidth;
    a.classList.add("hov-sb-open");
    setTimeout(() => { dot.remove(); a.classList.remove("hov-sb-open"); }, 900);
  };
  return <div ref={box} onPointerDown={fx}>{children}</div>;
}
