"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { useFeature } from "./SiteUi";

type Planet = { name: string; a: number; period: number; r: number; light: string; dark: string; ring?: boolean; venus?: boolean; phase: number };

// Orbit radius (scene units), period (seconds per turn), size and colours (lit side, night side).
const PLANETS: Planet[] = [
  { name: "Mercury", a: 0.2, period: 9, r: 0.012, light: "#D9D2C5", dark: "#4A4540", phase: 1.2 },
  { name: "Venus", a: 0.31, period: 15, r: 0.022, light: "#FFF1C9", dark: "#B9873E", venus: true, phase: 4.1 },
  { name: "Earth", a: 0.43, period: 24, r: 0.02, light: "#BFD6F2", dark: "#1D3150", phase: 2.4 },
  { name: "Mars", a: 0.55, period: 38, r: 0.015, light: "#F0A27E", dark: "#5A2114", phase: 5.3 },
  { name: "Jupiter", a: 0.74, period: 70, r: 0.045, light: "#F1DDBC", dark: "#6B5136", phase: 0.6 },
  { name: "Saturn", a: 0.93, period: 110, r: 0.036, light: "#EAD7A6", dark: "#6A5530", ring: true, phase: 3.3 },
];

/**
 * A small 3D solar system drawn on canvas: tilted orbits in perspective, planets lit from the Sun,
 * an asteroid belt, Saturn's rings and Venus outshining everything (bloom, flare and a light trail).
 * Follows the pointer gently, pauses off screen, draws a single still frame for reduced motion.
 */
type View = { yaw: number; pitch: number; zoom: number; speed: number };

function SolarCanvas({ className, label = false, aspect = "aspect-[2/1]", full = false, names, view, onHover }: { className?: string; label?: boolean; aspect?: string; full?: boolean; names?: Record<string, string>; view?: React.RefObject<View>; onHover?: (h: { name: string; x: number; y: number } | null) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true;
    let mx = 0, my = 0, tx = 0, ty = 0;
    let simT = 8, last = performance.now();
    const hits: { name: string; x: number; y: number; r: number }[] = [];

    // Asteroid belt and dust, fixed per mount.
    const belt = Array.from({ length: 220 }, (_, i) => {
      const rnd = (n: number) => { const x = Math.sin(i * 91.7 + n * 13.3) * 43758.5; return x - Math.floor(x); };
      return { a: 0.62 + rnd(1) * 0.07, ang: rnd(2) * Math.PI * 2, s: 0.4 + rnd(3) * 1.1, o: 0.25 + rnd(4) * 0.5, sp: 0.9 + rnd(5) * 0.2 };
    });

    const resize = () => {
      const b = el.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, b.width);
      h = Math.max(1, b.height);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible && !raf && !still) raf = requestAnimationFrame(frame); });
    io.observe(el);
    const move = (e: PointerEvent) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; };
    addEventListener("pointermove", move);

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      simT += dt * (view?.current.speed ?? 1);
      draw(simT);
      if (visible && !still) raf = requestAnimationFrame(frame);
    }

    function draw(t: number) {
      if (!ctx) return;
      mx += (tx - mx) * 0.04;
      my += (ty - my) * 0.04;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const v = view?.current;
      const S = Math.min(w, h * 1.6) * 0.5 * (v?.zoom ?? 1); // scene scale
      const cx = w / 2, cy = h / 2;
      const pitch = Math.min(1.5, Math.max(0.15, 1.08 + (v?.pitch ?? 0) + my * (full ? 0.05 : 0.25))); // ~62° looking down
      const yaw = t * 0.02 + mx * (full ? 0.1 : 0.6) + (v?.yaw ?? 0);
      hits.length = 0;
      const cp = Math.cos(pitch), sp = Math.sin(pitch), cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const F = 2.6;
      const project = (x: number, z: number, y = 0) => {
        const rx = x * cyw - z * syw;
        const rz = x * syw + z * cyw;
        const py = y * sp + rz * cp; // vertical on screen
        const pz = -y * cp + rz * sp; // depth (positive = away)
        const k = F / (F + pz);
        return { x: cx + rx * S * k, y: cy + py * S * k * 0.92, k, z: pz };
      };

      // Orbits: front half brighter than the back half.
      for (const p of PLANETS) {
        const N = 120;
        for (let i = 0; i < N; i++) {
          const a1 = (i / N) * Math.PI * 2, a2 = ((i + 1) / N) * Math.PI * 2;
          const A = project(Math.cos(a1) * p.a, Math.sin(a1) * p.a);
          const B = project(Math.cos(a2) * p.a, Math.sin(a2) * p.a);
          const front = (A.z + B.z) / 2 < 0;
          ctx.strokeStyle = p.venus ? `rgba(233,196,120,${front ? 0.75 : 0.3})` : `rgba(237,230,218,${front ? 0.22 : 0.08})`;
          ctx.lineWidth = p.venus ? 1.2 : 0.7;
          ctx.beginPath();
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(B.x, B.y);
          ctx.stroke();
        }
      }

      // Bodies to draw back to front.
      type Item = { z: number; draw: () => void };
      const items: Item[] = [];

      // Asteroid belt.
      for (const b of belt) {
        const ang = b.ang + (t / 55) * b.sp * Math.PI * 2 * 0.25;
        const P = project(Math.cos(ang) * b.a, Math.sin(ang) * b.a, Math.sin(b.ang * 7) * 0.006);
        items.push({ z: P.z, draw: () => { ctx.fillStyle = `rgba(214,198,170,${b.o * (P.z < 0 ? 1 : 0.5)})`; ctx.beginPath(); ctx.arc(P.x, P.y, b.s * P.k, 0, Math.PI * 2); ctx.fill(); } });
      }

      // The Sun.
      const sun = project(0, 0);
      items.push({
        z: 0,
        draw: () => {
          const R = S * 0.06;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const pulse = 1 + Math.sin(t * 1.3) * 0.04;
          let g = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, R * 5 * pulse);
          g.addColorStop(0, "rgba(255,214,140,0.55)");
          g.addColorStop(0.25, "rgba(231,170,90,0.22)");
          g.addColorStop(1, "rgba(120,40,60,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(sun.x, sun.y, R * 5 * pulse, 0, Math.PI * 2); ctx.fill();
          // corona rays
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + t * 0.05;
            const len = R * (2.2 + Math.sin(t * 2 + i) * 0.4);
            const rg = ctx.createLinearGradient(sun.x, sun.y, sun.x + Math.cos(a) * len, sun.y + Math.sin(a) * len);
            rg.addColorStop(0, "rgba(255,220,160,0.35)");
            rg.addColorStop(1, "rgba(255,220,160,0)");
            ctx.strokeStyle = rg; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(sun.x, sun.y); ctx.lineTo(sun.x + Math.cos(a) * len, sun.y + Math.sin(a) * len); ctx.stroke();
          }
          ctx.restore();
          g = ctx.createRadialGradient(sun.x - R * 0.3, sun.y - R * 0.3, R * 0.1, sun.x, sun.y, R);
          g.addColorStop(0, "#FFFBEA");
          g.addColorStop(0.6, "#FFD98A");
          g.addColorStop(1, "#E29A43");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(sun.x, sun.y, R, 0, Math.PI * 2); ctx.fill();
        },
      });

      for (const p of PLANETS) {
        const ang = p.phase + (t / p.period) * Math.PI * 2;
        const P = project(Math.cos(ang) * p.a, Math.sin(ang) * p.a);
        const R = Math.max(1.5, p.r * S * P.k);
        hits.push({ name: p.name, x: P.x, y: P.y, r: R });
        // direction to the Sun on screen, to light the sphere
        const dx = sun.x - P.x, dy = sun.y - P.y, dl = Math.hypot(dx, dy) || 1;
        const lx = P.x + (dx / dl) * R * 0.55, ly = P.y + (dy / dl) * R * 0.55;
        items.push({
          z: P.z,
          draw: () => {
            if (p.venus) {
              // light trail along the orbit
              ctx.save();
              ctx.globalCompositeOperation = "lighter";
              for (let i = 1; i <= 26; i++) {
                const ta = ang - i * 0.035;
                const Q = project(Math.cos(ta) * p.a, Math.sin(ta) * p.a);
                ctx.fillStyle = `rgba(255,214,150,${0.22 * (1 - i / 26)})`;
                ctx.beginPath(); ctx.arc(Q.x, Q.y, R * (1 - i / 34), 0, Math.PI * 2); ctx.fill();
              }
              // bloom
              const pulse = 1 + Math.sin(t * 2.2) * 0.12;
              const halo = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, R * 9 * pulse);
              halo.addColorStop(0, "rgba(255,236,190,0.9)");
              halo.addColorStop(0.12, "rgba(255,210,140,0.55)");
              halo.addColorStop(0.4, "rgba(201,164,106,0.18)");
              halo.addColorStop(1, "rgba(201,164,106,0)");
              ctx.fillStyle = halo;
              ctx.beginPath(); ctx.arc(P.x, P.y, R * 9 * pulse, 0, Math.PI * 2); ctx.fill();
              // four-point flare
              const L = R * 7 * pulse;
              for (const [ax, ay, len] of [[1, 0, L], [0, 1, L], [0.7, 0.7, L * 0.45], [0.7, -0.7, L * 0.45]] as const) {
                const fg = ctx.createLinearGradient(P.x - ax * len, P.y - ay * len, P.x + ax * len, P.y + ay * len);
                fg.addColorStop(0, "rgba(255,240,200,0)");
                fg.addColorStop(0.5, "rgba(255,240,200,0.85)");
                fg.addColorStop(1, "rgba(255,240,200,0)");
                ctx.strokeStyle = fg; ctx.lineWidth = 1.1;
                ctx.beginPath(); ctx.moveTo(P.x - ax * len, P.y - ay * len); ctx.lineTo(P.x + ax * len, P.y + ay * len); ctx.stroke();
              }
              ctx.restore();
            }
            if (p.ring) {
              // back half of the rings
              ring(P.x, P.y, R, P.k, Math.PI, Math.PI * 2);
            }
            const g = ctx.createRadialGradient(lx, ly, R * 0.05, P.x, P.y, R * 1.05);
            g.addColorStop(0, p.light);
            g.addColorStop(0.55, p.light);
            g.addColorStop(1, p.dark);
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, Math.PI * 2); ctx.fill();
            if (p.ring) ring(P.x, P.y, R, P.k, 0, Math.PI);
            if (p.venus && label) {
              ctx.font = `${Math.round(11 + R * 0.4)}px var(--font-mono), monospace`;
              ctx.fillStyle = "rgba(255,226,170,0.95)";
              ctx.fillText(`♀ ${(names?.Venus ?? "Venus").toUpperCase()}`, P.x + R * 2.2, P.y - R * 1.6);
            }
          },
        });
      }
      function ring(x: number, y: number, R: number, k: number, a0: number, a1: number) {
        ctx!.save();
        ctx!.strokeStyle = "rgba(234,215,166,0.75)";
        for (const [m, lw] of [[1.7, 1.6], [2.1, 1], [2.4, 0.6]] as const) {
          ctx!.lineWidth = lw * Math.max(0.6, k);
          ctx!.beginPath();
          ctx!.ellipse(x, y, R * m, R * m * Math.abs(Math.cos(pitch)) * 0.9 + 0.5, -0.35, a0, a1);
          ctx!.stroke();
        }
        ctx!.restore();
      }
      items.sort((a, b) => b.z - a.z);
      for (const it of items) it.draw();
    }

    const hover = (e: PointerEvent) => {
      if (!onHover) return;
      const b = cv.getBoundingClientRect();
      const x = e.clientX - b.left, y = e.clientY - b.top;
      const hit = hits.find((q) => Math.hypot(q.x - x, q.y - y) < q.r + 10);
      onHover(hit ? { name: hit.name, x: hit.x, y: hit.y } : null);
    };
    cv.addEventListener("pointermove", hover);
    if (still) draw(8);
    else raf = requestAnimationFrame(frame);
    return () => {
      cv.removeEventListener("pointermove", hover);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", move);
    };
  }, [label, full, names, view, onHover]);

  return (
    <div ref={wrap} aria-hidden className={cn("relative w-full", aspect, className)}>
      <canvas ref={canvas} className="absolute inset-0" />
    </div>
  );
}

const SPEEDS = [0.25, 1, 4, 16];

/**
 * The solar system. With `interactive`, a click opens it full screen: drag to turn it, wheel or
 * pinch to zoom, speed up time, hover a planet to read its name.
 */
export function Orbits({ className, label = false, aspect = "aspect-[2/1]", interactive = false, names, labels }: { className?: string; label?: boolean; aspect?: string; interactive?: boolean; names?: Record<string, string>; labels?: { open: string; close: string; hint: string; speed: string } }) {
  const [open, setOpen] = useState(false), on = useFeature("orbits3d");
  if (!on) return null;
  if (!interactive) return <SolarCanvas className={className} label={label} aspect={aspect} names={names} />;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("group relative block w-full cursor-zoom-in", className)} aria-label={labels?.open ?? "Open"}>
        <SolarCanvas label={label} aspect={aspect} names={names} />
        <span className="pointer-events-none absolute top-3 right-3 flex sm:top-auto sm:bottom-3 items-center gap-2 rounded-full border border-[#C9A46A]/40 bg-black/40 px-3 py-1.5 font-mono text-[11px] tracking-[0.16em] text-[#EDE6DA] uppercase opacity-70 backdrop-blur transition group-hover:opacity-100">
          <Icon name="search" className="h-3.5 w-3.5 text-[#C9A46A]" /> {labels?.open ?? "Open"}
        </span>
      </button>
      {open && <FullSky names={names} labels={labels} onClose={() => setOpen(false)} />}
    </>
  );
}

function FullSky({ names, labels, onClose }: { names?: Record<string, string>; labels?: { open: string; close: string; hint: string; speed: string }; onClose: () => void }) {
  const view = useRef<View>({ yaw: 0, pitch: 0, zoom: 1, speed: 1 });
  const [speed, setSpeed] = useState(1);
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", k);
      document.documentElement.style.overflow = prev;
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[250] overflow-hidden bg-[radial-gradient(ellipse_at_center,#2a1622_0%,#0C0B0D_70%)] text-[#EDE6DA]" role="dialog" aria-modal="true" data-lenis-prevent>
      <div
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onWheel={(e) => { view.current.zoom = Math.min(3.5, Math.max(0.5, view.current.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); }}
        onPointerDown={(e) => {
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pts.current.size === 2) {
            const [a, b] = [...pts.current.values()];
            pinch.current = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), z: view.current.zoom };
            drag.current = null;
          } else drag.current = { x: e.clientX, y: e.clientY, yaw: view.current.yaw, pitch: view.current.pitch };
        }}
        onPointerMove={(e) => {
          if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch.current && pts.current.size === 2) {
            const [a, b] = [...pts.current.values()];
            view.current.zoom = Math.min(3.5, Math.max(0.5, (pinch.current.z * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / pinch.current.d));
            return;
          }
          const d = drag.current;
          if (!d) return;
          view.current.yaw = d.yaw + (e.clientX - d.x) * 0.006;
          view.current.pitch = d.pitch + (e.clientY - d.y) * 0.004;
        }}
        onPointerUp={(e) => { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = null; drag.current = null; }}
        onPointerCancel={(e) => { pts.current.delete(e.pointerId); pinch.current = null; drag.current = null; }}
      >
        <SolarCanvas full label names={names} view={view} onHover={setHover} aspect="h-full" className="!h-full" />
      </div>
      {hover && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full pb-4" style={{ left: hover.x, top: hover.y }}>
          <span className="hov-swap block rounded-full border border-[#C9A46A]/50 bg-black/60 px-4 py-1.5 font-display text-lg italic backdrop-blur">{names?.[hover.name] ?? hover.name}</span>
        </div>
      )}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 p-5">
        <p className="font-mono text-[11px] tracking-[0.19em] text-[#EDE6DA]/60 uppercase">{labels?.hint}</p>
        <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 hover:border-[#C9A46A] hover:text-[#C9A46A]" aria-label={labels?.close ?? "Close"}>
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-2 p-6">
        <span className="mr-2 font-mono text-[11px] tracking-[0.19em] text-[#EDE6DA]/60 uppercase">{labels?.speed}</span>
        {SPEEDS.map((x) => (
          <button key={x} type="button" onClick={() => { view.current.speed = x; setSpeed(x); }} className={cn("h-9 min-w-12 rounded-full border px-3 font-mono text-xs transition", speed === x ? "border-[#C9A46A] bg-[#C9A46A] text-black" : "border-white/20 hover:border-[#C9A46A]")}>
            ×{x}
          </button>
        ))}
        <button type="button" onClick={() => { view.current.yaw = 0; view.current.pitch = 0; view.current.zoom = 1; }} className="h-9 rounded-full border border-white/20 px-4 font-mono text-[11px] tracking-[0.16em] uppercase hover:border-[#C9A46A]">↺</button>
      </div>
    </div>,
    document.body,
  );
}
