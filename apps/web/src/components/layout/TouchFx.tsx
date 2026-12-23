"use client";
import { useEffect } from "react";
import type { CursorFx, TapFx } from "@/lib/page-fx";

/** Small signs under the mouse and the finger (Admin › Theme › Effects, lib/page-fx.ts). Never with calm motion. */
const CARDS = "a[href*='/shop/'], article, [data-card], .hov-card, a img, a:has(img)";
const T = "\uFE0E";
const SIGNS: Record<Exclude<CursorFx, "off">, [text: string, cls: string][]> = {
  stars: [["✦", ""], ["✧", ""], ["✶", ""], ["⋆", ""]],
  hearts: [["♥", "pk"], ["✦", ""], ["♥", "pk"]],
  venus: [["♀", ""], ["♀", "pk"], ["✧", ""]],
  moons: [["☾", ""], ["✦", ""], ["☽", ""]],
  petals: [["", "pt"]],
  dust: [["", "du"]],
  comet: [["", "co"]],
};
function layerOf() {
  const el = document.createElement("div");
  el.className = "hov-sparkles"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el);
  return el;
}
/** One sign that flies off (dx, dy in px) and removes itself. */
function spark(layer: HTMLElement, x: number, y: number, [text, cls]: [string, string], dx: number, dy: number, size = 0.8 + Math.random() * 0.8) {
  if (layer.childElementCount > 44) return;
  const s = document.createElement("span");
  if (text) s.textContent = text + T;
  if (cls) s.className = cls;
  s.style.left = `${x}px`; s.style.top = `${y}px`;
  for (const [k, v] of [["--dx", `${dx}px`], ["--dy", `${dy}px`], ["--s", String(size)], ["--t", `${Math.round(Math.random() * 160 - 80)}deg`]] as const) s.style.setProperty(k, v);
  s.addEventListener("animationend", () => s.remove(), { once: true });
  window.setTimeout(() => s.remove(), 2400);
  layer.appendChild(s);
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CardSparkles({ kind }: { kind: CursorFx }) {
  useEffect(() => {
    if (kind === "off" || calm()) return;
    const layer = layerOf(), set = SIGNS[kind], falls = kind === "petals", still = kind === "comet";
    let last = 0, n = 0;
    const one = (x: number, y: number, k = 1) => spark(layer, x, y, set[n++ % set.length]!, still ? 0 : (Math.random() - 0.5) * 60 * k, still ? 0 : (falls ? 30 + Math.random() * 60 : -16 - Math.random() * 40) * k, still ? 0.2 : undefined);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - last < (still ? 14 : 42) || !(e.target as Element | null)?.closest?.(CARDS)) return;
      last = now; one(e.clientX, e.clientY);
    };
    // On a phone the finger has no «over»: the card you tap sparkles.
    const onDown = (e: PointerEvent) => { if (e.pointerType === "mouse" || !(e.target as Element | null)?.closest?.(CARDS)) return; for (let i = 0; i < 9; i++) window.setTimeout(() => one(e.clientX + (Math.random() - 0.5) * 34, e.clientY + (Math.random() - 0.5) * 34, 1.5), i * 26); };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerdown", onDown); layer.remove(); };
  }, [kind]);
  return null;
}

export function playTap(layer: HTMLElement, kind: TapFx, x: number, y: number) {
  if (kind === "ring" || kind === "drop") {
    for (let i = 0; i < (kind === "drop" ? 3 : 1); i++) { const s = document.createElement("span"); s.className = kind === "drop" ? "ri wa" : "ri"; s.style.left = `${x}px`; s.style.top = `${y}px`; s.style.setProperty("--w", `${i * 0.13}s`); s.addEventListener("animationend", () => s.remove(), { once: true }); layer.appendChild(s); }
  } else if (kind === "stars") for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.4; spark(layer, x, y, ["✦", ""], Math.cos(a) * 42, Math.sin(a) * 42, 0.9); }
  else if (kind === "venus") spark(layer, x, y - 14, ["♀", ""], 0, -46, 1.9);
  else if (kind === "hearts") for (let i = 0; i < 4; i++) spark(layer, x, y - 8, ["♥", "pk"], (i - 1.5) * 20, -40 - (i % 2) * 16, 1);
}
export function TapMark({ kind }: { kind: TapFx }) {
  useEffect(() => {
    if (kind === "off" || calm()) return;
    const layer = layerOf();
    // «click», not «touch»: scrolling with the finger leaves nothing. A key press has no place (detail 0).
    const on = (e: MouseEvent) => { if (e.detail) playTap(layer, kind, e.clientX, e.clientY); };
    document.addEventListener("click", on, true);
    return () => { document.removeEventListener("click", on, true); layer.remove(); };
  }, [kind]);
  return null;
}
