"use client";
import { useEffect, useRef } from "react";

/** The app's night sky: slow stars that twinkle and drift, with the occasional shooting star. */
export function Starfield({ density = 1 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const x = c.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0, shoot: { x: number; y: number; t: number } | null = null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const stars = Array.from({ length: Math.round(140 * density) }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.2, p: Math.random() * 6, s: Math.random() * 0.6 + 0.2 }));
    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      c.width = W * dpr;
      c.height = H * dpr;
    };
    size();
    window.addEventListener("resize", size);
    const draw = (now: number) => {
      const t = now / 1000;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);
      for (const s of stars) {
        const a = 0.25 + 0.6 * Math.sin(t * s.s + s.p) ** 2;
        const yy = ((s.y + t * 0.002 * s.s) % 1) * H;
        x.fillStyle = s.r > 1.1 ? `rgba(255,226,170,${a})` : `rgba(237,230,218,${a * 0.8})`;
        x.beginPath();
        x.arc(s.x * W, yy, s.r, 0, Math.PI * 2);
        x.fill();
      }
      if (!shoot && Math.random() < 0.002) shoot = { x: Math.random() * W * 0.7 + W * 0.3, y: Math.random() * H * 0.4, t: 0 };
      if (shoot) {
        shoot.t += 1;
        const len = 120, k = shoot.t * 9;
        const g = x.createLinearGradient(shoot.x - k, shoot.y + k * 0.45, shoot.x - k + len, shoot.y + k * 0.45 - len * 0.45);
        g.addColorStop(0, "rgba(255,226,170,0)");
        g.addColorStop(1, `rgba(255,226,170,${Math.max(0, 0.9 - shoot.t / 50)})`);
        x.strokeStyle = g;
        x.lineWidth = 1.4;
        x.beginPath();
        x.moveTo(shoot.x - k, shoot.y + k * 0.45);
        x.lineTo(shoot.x - k + len, shoot.y + k * 0.45 - len * 0.45);
        x.stroke();
        if (shoot.t > 50) shoot = null;
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [density]);
  return <canvas ref={ref} aria-hidden className="hov-app-stars pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
