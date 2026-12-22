"use client";
// 3D idea 29 (22/12): on the birthday falling stars gather and write the name. Drawn on a canvas; still for who asked for less motion.
import { useEffect, useRef, useState } from "react";

type P = { x: number; y: number; z: number; tx: number; ty: number; d: number; r: number; h: number };

export function BirthdayStars({ name, wish, again }: { name: string; wish: string; again: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const c = cv.current, x = c?.getContext("2d");
    if (!c || !x) return;
    const k = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight;
    c.width = W * k; c.height = H * k; x.scale(k, k);
    // The points of the name, read from a hidden drawing of it.
    const o = document.createElement("canvas"); o.width = W; o.height = H;
    const q = o.getContext("2d")!; const text = name.slice(0, 18);
    let fs = Math.min(H * 0.5, 150);
    const font = () => `600 ${fs}px ${getComputedStyle(c).fontFamily || "Georgia, serif"}`;
    q.font = font();
    while (q.measureText(text).width > W * 0.86 && fs > 18) { fs -= 2; q.font = font(); }
    q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(text, W / 2, H * 0.5);
    const px = q.getImageData(0, 0, W, H).data, step = Math.max(3, Math.round(fs / 24)), pts: P[] = [];
    for (let j = 0; j < H; j += step) for (let i = 0; i < W; i += step) if (px[(j * W + i) * 4 + 3]! > 130) pts.push({ x: 0, y: 0, z: 0, tx: i, ty: j, d: 0, r: 0, h: 0 });
    while (pts.length > 1500) pts.splice(Math.floor(Math.random() * pts.length), 1);
    for (const p of pts) { p.x = p.tx + W * (0.35 + Math.random() * 0.6); p.y = -40 - Math.random() * H * 1.2; p.z = Math.random(); p.d = Math.random() * 1.9; p.r = 0.8 + Math.random() * 1.4; p.h = 38 + Math.random() * 14; }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sky = Array.from({ length: 90 }, () => [Math.random() * W, Math.random() * H, 0.4 + Math.random(), Math.random() * 6] as const);
    let raf = 0, t0 = 0;
    const ease = (v: number) => 1 - Math.pow(1 - v, 3);
    const draw = (now: number) => {
      t0 ||= now; const t = still ? 9 : (now - t0) / 1000;
      x.clearRect(0, 0, W, H);
      for (const [a, b, r, f] of sky) { x.globalAlpha = 0.25 + 0.2 * Math.sin(t * 1.4 + f); x.fillStyle = "#fff"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
      for (const p of pts) {
        const v = Math.max(0, Math.min(1, (t - p.d) / 1.5)); if (!v) continue;
        const e = ease(v), X = p.x + (p.tx - p.x) * e, Y = p.y + (p.ty - p.y) * e, tail = (1 - v) * 46;
        x.globalAlpha = v < 1 ? 0.85 : 0.75 + 0.25 * Math.sin(t * 3 + p.tx * 0.3);
        if (tail > 1) { x.strokeStyle = `hsl(${p.h} 90% 80% / .5)`; x.lineWidth = p.r * 0.8; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + tail * 0.6, Y - tail); x.stroke(); }
        x.fillStyle = `hsl(${p.h} 88% ${76 + p.z * 16}%)`; x.beginPath(); x.arc(X, Y, p.r, 0, 7); x.fill();
      }
      x.globalAlpha = 1;
      if (!still && t < 14) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [name, run]);
  return (
    <div className="relative mx-auto mb-8 max-w-[1200px] overflow-hidden rounded-3xl bg-[radial-gradient(90%_120%_at_50%_0%,#2A2352,#0A0814)] text-[#EDE6DA]">
      <canvas ref={cv} role="img" aria-label={name} className="block h-[220px] w-full font-display md:h-[320px]" />
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 pb-6 text-center">
        <p className="font-display text-2xl">{wish}</p>
        <button type="button" onClick={() => setRun((v) => v + 1)} className="min-h-11 rounded-full border border-white/25 px-5 text-[14px] hover:border-[#C9A46A]">{again}</button>
      </div>
    </div>
  );
}
