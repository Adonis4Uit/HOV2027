"use client";
import { useEffect } from "react";
import type { SiteFx } from "@/lib/site-themes";

/** Cards and pictures that sparkle under the pointer (Admin › Theme Site › Effects). Mouse only, never with calm motion. */
const CARDS = "a[href*='/shop/'], article, [data-card], .hov-card, a img";

export function CardCursor({ kind }: { kind: SiteFx["cursor"] }) {
  useEffect(() => {
    if (kind === "off") return;
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.createElement("div");
    layer.className = "hov-sparkles";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    const glyphs = kind === "hearts" ? ["♥", "♡", "✦"] : ["✦", "✧", "⋆", "✶"];
    let last = 0;
    let n = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - last < 45) return;
      const el = e.target as Element | null;
      if (!el?.closest?.(CARDS)) return;
      last = now;
      if (layer.childElementCount > 26) return;
      const s = document.createElement("span");
      s.textContent = glyphs[n++ % glyphs.length]!;
      s.style.left = `${e.clientX}px`;
      s.style.top = `${e.clientY}px`;
      s.style.setProperty("--dx", `${(Math.random() - 0.5) * 46}px`);
      s.style.setProperty("--dy", `${-18 - Math.random() * 34}px`);
      s.style.setProperty("--s", `${0.7 + Math.random() * 0.7}`);
      s.addEventListener("animationend", () => s.remove(), { once: true });
      layer.appendChild(s);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      layer.remove();
    };
  }, [kind]);
  return null;
}
