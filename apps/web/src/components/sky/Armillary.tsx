"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { COLOURS } from "@/lib/style";

type V3 = [number, number, number];
const TILT = (23.44 * Math.PI) / 180;
const DEG = Math.PI / 180;

/** A great or small circle of the sphere, as points (unit radius). */
function circle(kind: "meridian" | "parallel" | "ecliptic", a: number, n = 120): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    if (kind === "meridian") out.push([Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)]);
    else if (kind === "parallel") out.push([Math.cos(t) * Math.cos(a), Math.sin(a), Math.sin(t) * Math.cos(a)]);
    else out.push(ecl(t));
  }
  return out;
}
/** A point of the ecliptic (longitude in radians), tilted from the equator. */
function ecl(lon: number): V3 {
  const x = Math.cos(lon), z = Math.sin(lon);
  return [x, -z * Math.sin(TILT), z * Math.cos(TILT)];
}

/**
 * An armillary sphere drawn in real 3D (two canvases, so rings pass behind and in front of the
 * centre): meridians, tropics, the tilted ecliptic with its twelve signs, and at the heart a glowing
 * Venus in violet and bordeaux. The sign Venus walks in now is lit and joined to her by a ray.
 * The Sun and the Moon stand at their real place of today on the same band (22/12), with their names.
 * It turns by itself; drag or swipe to spin it. A tap on a sign turns it to the front and opens its
 * card (Venus in that sign, its taste and colours, links to its chapter and its pieces). Still for reduced motion.
 */
export function Armillary({ className, venusLon = 0, sunLon, moonLon, signBase = "/venus" }: { className?: string; venusLon?: number; sunLon?: number; moonLon?: number; signBase?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const tokens = useRef<(HTMLSpanElement | null)[]>([]);
  const venusSign = Math.floor((((venusLon % 360) + 360) % 360) / 30);
  const [open, setOpen] = useState<number | null>(null);
  const openRef = useRef<number | null>(null);
  openRef.current = open;
  const focus = useRef<(i: number) => void>(() => {});
  // Zoom: pinch (two fingers, also to move), Ctrl/⌘ + wheel or the wheel once zoomed, the + − buttons, double tap to reset.
  const zoomCtl = useRef<{ by: (f: number) => void; reset: () => void }>({ by: () => {}, reset: () => {} });
  const venusEl = useRef<HTMLSpanElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const tz = useTranslations("Armillary");
  const nSun = tz("sun"), nMoon = tz("moon"), nVenus = tz("venus");

  useEffect(() => {
    const el = host.current, cb = back.current, cf = front.current;
    if (!el || !cb || !cf) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bx = cb.getContext("2d")!, fx = cf.getContext("2d")!;
    let W = 0, dpr = 1;
    const size = () => {
      W = el.clientWidth;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [cb, cf]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(W * dpr);
      }
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    const rings: { pts: V3[]; w: number; a: number; gold?: boolean }[] = [
      ...[0, 30, 60, 90, 120, 150].map((d) => ({ pts: circle("meridian", d * DEG), w: 1, a: 0.45 })),
      { pts: circle("parallel", 0), w: 1.3, a: 0.6 },
      { pts: circle("parallel", TILT), w: 0.8, a: 0.35 },
      { pts: circle("parallel", -TILT), w: 0.8, a: 0.35 },
      { pts: circle("parallel", 66.56 * DEG), w: 0.7, a: 0.25 },
      { pts: circle("parallel", -66.56 * DEG), w: 0.7, a: 0.25 },
      { pts: circle("ecliptic", 0, 180), w: 3.2, a: 1, gold: true },
    ];
    // Sign boundaries: short ticks across the ecliptic band.
    const ticks: [V3, V3][] = Array.from({ length: 36 }, (_, i) => {
      const p = ecl(i * 10 * DEG);
      const k = i % 3 === 0 ? 0.07 : 0.035;
      return [[p[0] * (1 - k), p[1] * (1 - k), p[2] * (1 - k)], [p[0] * (1 + k), p[1] * (1 + k), p[2] * (1 + k)]];
    });
    // A few far stars around the sphere.
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const stars = Array.from({ length: 70 }, () => {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = 1.25 + rnd() * 0.35;
      const s = Math.sqrt(1 - u * u);
      return { p: [s * Math.cos(th) * r, u * r, s * Math.sin(th) * r] as V3, tw: rnd() * 6, z: 0.4 + rnd() * 1.1 };
    });

    let ry = -35 * DEG, rx = 18 * DEG, v = 0.0022, raf = 0, visible = true, t0 = performance.now();
    let goal: number | null = null;
    let drag: { x: number; y: number; ry: number; rx: number; t: number } | null = null;
    let zoom = 1, panX = 0, panY = 0;
    const clampPan = () => { const m = W * 0.45 * Math.max(0, zoom - 0.6); panX = Math.max(-m, Math.min(m, panX)); panY = Math.max(-m, Math.min(m, panY)); };
    const setZoom = (z: number, cx = W / 2, cy = W / 2) => {
      const nz = Math.max(0.6, Math.min(3.5, z));
      // Keep the point under the fingers / cursor where it is.
      panX = cx - W / 2 - ((cx - W / 2 - panX) * nz) / zoom;
      panY = cy - W / 2 - ((cy - W / 2 - panY) * nz) / zoom;
      zoom = nz;
      if (Math.abs(zoom - 1) < 0.03) { zoom = 1; panX = 0; panY = 0; }
      clampPan();
      setZoomed(zoom !== 1);
    };
    zoomCtl.current = { by: (f) => setZoom(zoom * f), reset: () => { zoom = 1; panX = 0; panY = 0; setZoomed(false); } };
    const project = (p: V3): [number, number, number, number] => {
      // rotate about Y, then about X
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
      const y2 = p[1] * cx - z1 * sx, z2 = p[1] * sx + z1 * cx;
      const R = W * 0.4 * zoom, f = 3.2;
      const k = f / (f - z2);
      return [W / 2 + panX + x1 * R * k, W / 2 + panY - y2 * R * k, z2, k * Math.sqrt(zoom)];
    };

    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      if (venusEl.current) venusEl.current.style.transform = zoom === 1 ? "" : `translate(${panX.toFixed(1)}px,${panY.toFixed(1)}px) scale(${zoom.toFixed(3)})`;
      for (const [c, x] of [[cb, bx], [cf, fx]] as const) {
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.clearRect(0, 0, c.width, c.height);
        x.lineCap = "round";
      }
      // Stars (behind everything).
      for (const s of stars) {
        const [px, py, z] = project(s.p);
        const a = (0.25 + 0.35 * Math.sin(t * 1.3 + s.tw) ** 2) * (z < 0 ? 0.6 : 1);
        bx.fillStyle = `rgba(201,164,106,${a.toFixed(3)})`;
        bx.beginPath();
        bx.arc(px, py, s.z, 0, Math.PI * 2);
        bx.fill();
      }
      // Rings: the half turned away goes on the back canvas (behind Venus), the rest in front.
      for (const r of rings) {
        let prev = project(r.pts[0]!);
        for (let i = 1; i < r.pts.length; i++) {
          const cur = project(r.pts[i]!);
          const z = (prev[2] + cur[2]) / 2;
          const x = z < 0 ? bx : fx;
          const depth = (z + 1) / 2; // 0 back … 1 front
          const alpha = r.a * (0.18 + 0.82 * depth);
          x.strokeStyle = r.gold ? `rgba(${Math.round(176 + 40 * depth)},${Math.round(136 + 40 * depth)},${Math.round(78 + 40 * depth)},${alpha.toFixed(3)})` : `rgba(201,164,106,${alpha.toFixed(3)})`;
          x.lineWidth = r.w * (0.55 + 0.6 * depth) * cur[3];
          if (r.gold) {
            x.shadowColor = `rgba(230,190,120,${(0.6 * depth).toFixed(2)})`;
            x.shadowBlur = 10 * depth;
          }
          x.beginPath();
          x.moveTo(prev[0], prev[1]);
          x.lineTo(cur[0], cur[1]);
          x.stroke();
          x.shadowBlur = 0;
          prev = cur;
        }
      }
      for (const [a, b] of ticks) {
        const pa = project(a), pb = project(b);
        const z = (pa[2] + pb[2]) / 2;
        const x = z < 0 ? bx : fx;
        x.strokeStyle = `rgba(201,164,106,${(0.25 + 0.6 * ((z + 1) / 2)).toFixed(3)})`;
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(pa[0], pa[1]);
        x.lineTo(pb[0], pb[1]);
        x.stroke();
      }
      // The ray from Venus to the sign she is in now.
      const vp = project(ecl((venusLon * DEG)));
      const vx = vp[2] < 0 ? bx : fx;
      const g = vx.createLinearGradient(W / 2, W / 2, vp[0], vp[1]);
      g.addColorStop(0, "rgba(214,120,190,0)");
      g.addColorStop(0.35, "rgba(214,120,190,.55)");
      g.addColorStop(1, "rgba(255,226,170,.95)");
      vx.strokeStyle = g;
      vx.lineWidth = 1.6;
      vx.setLineDash([3, 5]);
      vx.lineDashOffset = -t * 18;
      vx.beginPath();
      vx.moveTo(W / 2, W / 2);
      vx.lineTo(vp[0], vp[1]);
      vx.stroke();
      vx.setLineDash([]);
      vx.fillStyle = "#FFE6B0";
      vx.shadowColor = "rgba(255,210,140,.95)";
      vx.shadowBlur = 16;
      vx.beginPath();
      vx.arc(vp[0], vp[1], 3.4 * vp[3], 0, Math.PI * 2);
      vx.fill();
      vx.shadowBlur = 0;
      // The Sun and the Moon of today on the same band, and the three names (fainter when they are behind).
      const name = (x: CanvasRenderingContext2D, q: [number, number, number, number], text: string, dy: number) => {
        const a = 0.62 + 0.38 * ((q[2] + 1) / 2);
        x.font = `500 ${Math.round(12.5 * Math.min(1.5, q[3]))}px ui-sans-serif, system-ui, sans-serif`;
        x.textAlign = "center";
        // On a small dark plate, so it reads on light and dark pages alike.
        const w = x.measureText(text).width + 12, h = 18 * Math.min(1.5, q[3]);
        x.fillStyle = `rgba(12,11,13,${(a * 0.82).toFixed(2)})`;
        x.beginPath(); x.roundRect(q[0] - w / 2, q[1] + dy - h * 0.74, w, h, h / 2); x.fill();
        x.fillStyle = `rgba(255,236,200,${a.toFixed(2)})`; x.fillText(text, q[0], q[1] + dy);
      };
      if (sunLon != null) {
        const q = project(ecl(sunLon * DEG)), x = q[2] < 0 ? bx : fx, r = 6.5 * q[3];
        const sg = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 2.6);
        sg.addColorStop(0, "rgba(255,246,214,1)"); sg.addColorStop(0.36, "rgba(255,206,110,.95)"); sg.addColorStop(0.42, "rgba(255,180,80,.4)"); sg.addColorStop(1, "rgba(255,170,70,0)");
        x.globalAlpha = 0.45 + 0.55 * ((q[2] + 1) / 2);
        x.fillStyle = sg; x.beginPath(); x.arc(q[0], q[1], r * 2.6, 0, Math.PI * 2); x.fill();
        x.globalAlpha = 1;
        name(x, q, nSun, -15 * q[3]);
      }
      if (moonLon != null) {
        const q = project(ecl(moonLon * DEG)), x = q[2] < 0 ? bx : fx, r = 5.2 * q[3];
        x.globalAlpha = 0.45 + 0.55 * ((q[2] + 1) / 2);
        x.shadowColor = "rgba(215,225,240,.8)"; x.shadowBlur = 10;
        x.fillStyle = "#E9EDF3"; x.beginPath(); x.arc(q[0], q[1], r, 0, Math.PI * 2); x.fill();
        x.shadowBlur = 0; x.strokeStyle = "rgba(60,66,84,.7)"; x.lineWidth = 0.8; x.stroke(); x.fillStyle = "rgba(120,130,150,.45)";
        x.beginPath(); x.arc(q[0] - r * 0.3, q[1] - r * 0.2, r * 0.24, 0, 7); x.arc(q[0] + r * 0.32, q[1] + r * 0.3, r * 0.18, 0, 7); x.fill();
        x.globalAlpha = 1;
        name(x, q, nMoon, 21 * q[3]);
      }
      if (sunLon != null) name(vx, vp, nVenus, 20 * vp[3]);
      // Sign tokens: always facing you, smaller and fainter when behind, under Venus when behind.
      SIGNS.forEach((_, i) => {
        const node = tokens.current[i];
        if (!node) return;
        const [px, py, z, k] = project(ecl((i * 30 + 15) * DEG));
        const depth = (z + 1) / 2;
        node.style.transform = `translate(${(px - 14).toFixed(1)}px,${(py - 14).toFixed(1)}px) scale(${(0.62 + 0.5 * depth * k).toFixed(3)})`;
        node.style.opacity = (0.35 + 0.65 * depth).toFixed(2);
        node.style.zIndex = z < 0 ? "1" : "4";
        node.toggleAttribute("data-on", openRef.current === i);
      });
    };
    // Turn the sphere so a sign comes to the front (the shortest way round).
    focus.current = (i: number) => {
      const lon = (i * 30 + 15) * DEG;
      const p = ecl(lon);
      // rotation about Y that brings (x, z) to face +z
      let target = Math.atan2(-p[0], p[2]);
      while (target - ry > Math.PI) target -= 2 * Math.PI;
      while (target - ry < -Math.PI) target += 2 * Math.PI;
      goal = target;
      rx += (12 * DEG - rx) * 0.6;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = (now: number) => {
      if (goal !== null && !drag) {
        const d = goal - ry;
        ry += d * 0.09;
        if (Math.abs(d) < 0.002) goal = null;
      } else if (!drag && !reduce && openRef.current === null) ry += v;
      v += (0.0022 - v) * 0.02;
      draw(now);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);

    let moved = false;
    const fingers = new Map<number, { x: number; y: number }>();
    let pinch: { d: number; z: number; mx: number; my: number; px: number; py: number } | null = null;
    let lastTap = 0;
    const local = (x: number, y: number) => { const b = el.getBoundingClientRect(); return [x - b.left, y - b.top] as const; };
    const down = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.("[data-nozoom]")) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        const [mx, my] = local((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
        pinch = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1, z: zoom, mx, my, px: panX, py: panY };
        drag = null; moved = true;
        return;
      }
      // Double tap / double click: back to the normal size.
      if (performance.now() - lastTap < 300 && zoom !== 1) { zoomCtl.current.reset(); lastTap = 0; }
      else lastTap = performance.now();
      drag = { x: e.clientX, y: e.clientY, ry, rx, t: performance.now() };
      moved = false;
      goal = null;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && fingers.size >= 2) {
        const [a, b] = [...fingers.values()];
        const [mx, my] = local((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
        zoom = pinch.z; panX = pinch.px; panY = pinch.py;
        setZoom(pinch.z * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / pinch.d), pinch.mx, pinch.my);
        panX += mx - pinch.mx; panY += my - pinch.my; clampPan();
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.hypot(dx, e.clientY - drag.y) < 8) return;
      moved = true;
      const nry = drag.ry + dx * 0.008;
      v = (nry - ry) * 0.6;
      ry = nry;
      if (e.pointerType === "mouse") rx = Math.max(-70 * DEG, Math.min(70 * DEG, drag.rx + (e.clientY - drag.y) * 0.006));
    };
    // A tap (no drag) on a sign: the nearest token under the finger, the front ones first.
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (pinch) { if (fingers.size < 2) pinch = null; drag = null; return; }
      const wasTap = !!drag && !moved;
      drag = null;
      if (!wasTap) return;
      const box = el.getBoundingClientRect();
      const x = e.clientX - box.left, y = e.clientY - box.top;
      let best = -1, bestD = Infinity;
      SIGNS.forEach((_, i) => {
        const [px, py, z, k] = project(ecl((i * 30 + 15) * DEG));
        const d = Math.hypot(px - x, py - y) - (z > 0 ? 6 : 0);
        if (d < 26 * k && d < bestD) {
          best = i;
          bestD = d;
        }
      });
      tapped = best;
    };
    // The card opens on the click that follows the tap (opening it on pointerup would let that click
    // land on the new backdrop and close it again on phones).
    let tapped = -1;
    const click = () => {
      if (tapped < 0) return;
      focus.current(tapped);
      setOpen(tapped);
      tapped = -1;
    };
    el.addEventListener("click", click);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); pinch = null; drag = null; });
    // The wheel zooms with Ctrl/⌘ (or a trackpad pinch), or once already zoomed; otherwise the page scrolls as usual.
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey || zoom !== 1)) return;
      e.preventDefault();
      const [cx, cy] = local(e.clientX, e.clientY);
      setZoom(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), cx, cy);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    // One finger scrolls the page up and down (touch-action pan-y) and turns the sphere sideways; two fingers zoom:
    // the browser must not zoom the page then.
    const two = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
    el.addEventListener("touchstart", two, { passive: false });
    el.addEventListener("touchmove", two, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("click", click);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("touchstart", two);
      el.removeEventListener("touchmove", two);
    };
  }, [venusLon, sunLon, moonLon, nSun, nMoon, nVenus]);

  return (
    <div ref={host} className={cn("relative aspect-square cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing", className)}>
      {/* A soft violet glow behind the whole sphere. */}
      <span className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(150,52,120,.22),rgba(110,31,75,.08)_45%,transparent_70%)] blur-2xl" />
      <canvas ref={back} aria-hidden className="absolute inset-0 z-0 h-full w-full" />
      {/* Venus at the heart: a lit sphere in violet and bordeaux, breathing light, with her sign. */}
      <span ref={venusEl} aria-hidden className="absolute top-1/2 left-1/2 z-[2] h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2">
        <span className="absolute -inset-[45%] animate-[hov-venus-halo_5s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(214,110,180,.45),rgba(122,30,72,.22)_42%,transparent_68%)]" />
        <span className="absolute -inset-[14%] animate-[hov-venus-ring_9s_linear_infinite] rounded-full border border-[#E7B6D9]/30 [border-top-color:rgba(255,226,170,.8)]" />
        <span className="absolute inset-0 overflow-hidden rounded-full bg-[radial-gradient(circle_at_32%_28%,#FCE3F2_0%,#E39BCB_14%,#B04A8E_36%,#7A1E4E_62%,#3A0A22_84%,#1A0410_100%)] shadow-[inset_-14px_-18px_30px_rgba(20,2,12,.75),inset_6px_8px_18px_rgba(255,220,240,.35),0_0_40px_rgba(196,80,150,.65),0_0_90px_rgba(122,30,72,.55)]">
          {/* Drifting cloud bands, as on the real planet. */}
          <span className="absolute -inset-x-1/2 inset-y-0 animate-[hov-venus-clouds_14s_linear_infinite] bg-[repeating-linear-gradient(-14deg,transparent_0_9%,rgba(255,214,236,.16)_11%,transparent_15%,rgba(90,10,45,.22)_19%,transparent_24%)] mix-blend-soft-light" />
          <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_70%_78%,rgba(255,170,120,.28),transparent_45%)]" />
        </span>
        <svg viewBox="0 0 40 40" className="absolute inset-[24%] h-[52%] w-[52%] drop-shadow-[0_0_6px_rgba(255,226,170,.9)]">
          <defs>
            <linearGradient id="hov-venus-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF1CF" />
              <stop offset=".55" stopColor="#E3C27E" />
              <stop offset="1" stopColor="#B98A3E" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="14.5" r="8.5" fill="none" stroke="url(#hov-venus-gold)" strokeWidth="2.4" />
          <path d="M20 23v13M14 30.5h12" fill="none" stroke="url(#hov-venus-gold)" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      <canvas ref={front} className="pointer-events-none absolute inset-0 z-[3] h-full w-full" />
      {SIGNS.map((s, i) => (
        <span
          key={s}
          ref={(n) => {
            tokens.current[i] = n;
          }}
          className={cn(
            "pointer-events-none absolute top-0 left-0 flex h-7 w-7 items-center justify-center rounded-full border transition-[box-shadow,background-color] duration-500 will-change-transform data-[on]:border-[#FFE2A8] data-[on]:bg-[#7A1E4E] data-[on]:text-[#FFE2A8] data-[on]:shadow-[0_0_0_4px_rgba(255,226,170,.25),0_0_24px_rgba(214,110,180,.9)]",
            i === venusSign ? "border-[#FFE2A8] bg-[#2A0B1D] text-[#FFE2A8] shadow-[0_0_18px_rgba(255,210,140,.85)]" : "border-gold/40 bg-[#0C0B0D]/85 text-gold",
          )}
        >
          <Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5" />
        </span>
      ))}
      {open !== null && typeof document !== "undefined" &&
        createPortal(
          <SignSheet
            i={open}
            base={signBase}
            venusHere={open === venusSign}
            onClose={() => setOpen(null)}
            onMove={(d) => {
              const n = (open + d + 12) % 12;
              focus.current(n);
              setOpen(n);
            }}
          />,
          document.body,
        )}
      {/* Zoom: buttons, and a hint that fingers and wheel work too. */}
      <div data-nozoom className="absolute right-2 bottom-2 z-[6] flex flex-col items-center gap-1.5">
        <button type="button" aria-label={tz("zoomIn")} title={tz("zoomIn")} onClick={() => zoomCtl.current.by(1.3)} className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-[#0C0B0D]/80 text-lg leading-none text-gold backdrop-blur transition hover:border-gold">+</button>
        <button type="button" aria-label={tz("zoomOut")} title={tz("zoomOut")} onClick={() => zoomCtl.current.by(1 / 1.3)} className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-[#0C0B0D]/80 text-lg leading-none text-gold backdrop-blur transition hover:border-gold">−</button>
        {zoomed && <button type="button" aria-label={tz("zoomReset")} title={tz("zoomReset")} onClick={() => zoomCtl.current.reset()} className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-[#0C0B0D]/80 text-gold backdrop-blur transition hover:border-gold"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="12" cy="12" r="7" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg></button>}
      </div>
      <p data-nozoom className="pointer-events-none absolute bottom-2 left-2 z-[6] max-w-[70%] animate-[hov-fade-in_.6s_both,hov-hint-out_.8s_7s_forwards] rounded-full bg-[#0C0B0D]/70 px-3 py-1 text-[11px] leading-snug tracking-[0.06em] text-gold/90 backdrop-blur">{tz("zoomHint")}</p>
    </div>
  );
}

/** The card of a sign opened from the sphere. */
function SignSheet({ i, base, venusHere, onClose, onMove }: { i: number; base: string; venusHere: boolean; onClose: () => void; onMove: (d: 1 | -1) => void }) {
  const t = useTranslations("Armillary");
  const ts = useTranslations("Signs");
  const tin = useTranslations("SignsIn");
  const tst = useTranslations("Style");
  const te = useTranslations("Shop.element");
  const sign = SIGNS[i] as Sign;
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onMove(1);
      if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose, onMove]);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 backdrop-blur-[3px] md:items-center" onClick={onClose} role="dialog" aria-modal aria-label={ts(sign)}>
      <div
        key={sign}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md animate-[hov-sheet-up_.55s_cubic-bezier(.2,.9,.25,1)_both] overflow-hidden rounded-t-[2rem] bg-[#0C0B0D] px-6 pt-7 pb-[calc(1.75rem+env(safe-area-inset-bottom))] text-[#EDE6DA] shadow-[0_-30px_80px_-20px_rgba(0,0,0,.6)] ring-1 ring-[#C9A46A]/25 md:rounded-[2rem]"
      >
        <span aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(176,74,142,.55),rgba(122,30,78,.2)_45%,transparent_70%)]" />
        <button type="button" onClick={onClose} aria-label={t("close")} className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 hover:border-[#C9A46A]">
          <Icon name="close" className="h-4 w-4" />
        </button>
        <div className="relative flex flex-col items-center text-center">
          <span className="flex h-20 w-20 animate-[hov-pop_.6s_ease-out] items-center justify-center rounded-full border border-[#FFE2A8]/70 bg-[radial-gradient(circle_at_35%_30%,#B04A8E,#3A0A22)] text-[#FFE2A8] shadow-[0_0_40px_rgba(214,110,180,.6)]">
            <Icon name={ZODIAC_ICONS[sign]} className="h-9 w-9" />
          </span>
          <p className="mt-4 text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{ts(sign)} · {te(ELEMENT_OF[sign])}{venusHere ? ` · ${t("here")}` : ""}</p>
          <h3 className="mt-2 font-display text-4xl leading-none">{t("venusIn", { sign: tin(sign) })}</h3>
          <p className="mt-2 font-display text-lg text-[#EDE6DA]/70 italic">{tst(`${sign}.archetype`)}</p>
          <p className="mt-4 text-[15px] leading-relaxed text-[#EDE6DA]/80">“{tst(`${sign}.essence`)}”</p>
          <p className="mt-5 flex gap-2">
            {COLOURS[sign].map((c) => <span key={c} className="h-8 w-8 rounded-full ring-1 ring-white/20" style={{ background: c }} />)}
          </p>
          <div className="mt-7 grid w-full grid-cols-2 gap-2">
            <Link href={`${base}/${sign}`} className="inline-flex h-12 items-center justify-center bg-[#EDE6DA] px-4 text-[11px] tracking-[0.18em] text-[#0C0B0D] uppercase hover:bg-[#C9A46A]">{t("chapter")}</Link>
            <Link href={`/shop?venus=${sign}`} className="inline-flex h-12 items-center justify-center border border-white/25 px-4 text-[11px] tracking-[0.18em] uppercase hover:border-[#C9A46A] hover:text-[#C9A46A]">{t("pieces")}</Link>
          </div>
          <div className="mt-5 flex w-full items-center justify-between text-[11px] tracking-[0.18em] text-[#EDE6DA]/60 uppercase">
            <button type="button" onClick={() => onMove(-1)} className="flex h-10 items-center gap-2 hover:text-[#C9A46A]">← {ts(SIGNS[(i + 11) % 12] as Sign)}</button>
            <button type="button" onClick={() => onMove(1)} className="flex h-10 items-center gap-2 hover:text-[#C9A46A]">{ts(SIGNS[(i + 1) % 12] as Sign)} →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
