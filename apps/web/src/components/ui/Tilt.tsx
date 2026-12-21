"use client";

import { useEffect, useRef } from "react";

/**
 * Parallax by tilting (3D ideas 35 and 36). Put it INSIDE a positioned box: it writes the CSS variables --tx and --ty
 * (from -1 to 1) on its parent, from the phone's gyroscope or, on a computer, from where the pointer is over the box.
 * The layers of the box move with `.hov-px` (far: follows the tilt) and `.hov-px-near` (near: goes the other way).
 * Nothing moves with «reduce motion». iPhones ask for permission to read the gyroscope: the first tap asks it.
 */
export function Tilt() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0, ty = 0, gx = 0, gy = 0, raf = 0, base: [number, number] | null = null;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const loop = () => {
      tx += (gx - tx) * 0.08; ty += (gy - ty) * 0.08;
      box.style.setProperty("--tx", tx.toFixed(3)); box.style.setProperty("--ty", ty.toFixed(3));
      raf = Math.abs(gx - tx) + Math.abs(gy - ty) > 0.002 ? requestAnimationFrame(loop) : 0;
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const orient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      if (!base) base = [e.gamma, e.beta]; // the way the phone is held when the page opens counts as «flat»
      gx = clamp((e.gamma - base[0]) / 22); gy = clamp((e.beta - base[1]) / 22);
      go();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = box.getBoundingClientRect();
      gx = clamp(((e.clientX - r.left) / r.width) * 2 - 1); gy = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
      go();
    };
    const leave = () => { gx = 0; gy = 0; go(); };
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    const ask = () => { DOE?.requestPermission?.().then((s) => { if (s === "granted") addEventListener("deviceorientation", orient); }).catch(() => {}); };
    if (typeof DOE?.requestPermission === "function") box.addEventListener("click", ask, { once: true });
    else addEventListener("deviceorientation", orient);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("deviceorientation", orient);
      box.removeEventListener("pointermove", move); box.removeEventListener("pointerleave", leave); box.removeEventListener("click", ask);
    };
  }, []);
  return <span ref={ref} hidden />;
}
