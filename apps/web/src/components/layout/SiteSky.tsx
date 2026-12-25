"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { SkyFx } from "@/lib/page-fx";

/**
 * The animated sky of the site (Admin › Theme › Effects). Two places: far things (planets, constellations, the Moon, the veils
 * of the aurora) stay behind the page and show where it has no colour of its own; light things (stars, dust, petals, snow) float
 * in front, small and never in the way of a finger. About 30 frames a second, still when the page is hidden.
 */
const GLYPH: Record<string, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };
const FRONT = new Set<SkyFx>(["stars", "shooting", "dust", "petals", "snow"]);
type Bit = { x: number; y: number; r: number; p: number; s: number; w: number };
type Planet = { body: string; lon: number };

export function SiteSky({ kind, planets, moon = 180 }: { kind: SkyFx; planets?: Planet[]; moon?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const data = useRef({ planets, moon }); data.current = { planets, moon };
  useEffect(() => {
    const c = cv.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, dpr = Math.min(1.75, devicePixelRatio || 1);
    let W = 0, H = 0, raf = 0, last = 0, stop = false, face: HTMLCanvasElement | null = null;
    const count = kind === "dust" ? 46 : kind === "petals" ? 16 : kind === "snow" ? 60 : kind === "shooting" ? 26 : kind === "stars" ? 54 : 90;
    const bits: Bit[] = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), r: Math.random(), p: Math.random() * 6.28, s: 0.5 + Math.random(), w: Math.random() }));
    const size = () => { W = innerWidth; H = innerHeight; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    if (kind === "moon") void import("@/lib/moon-face").then((m) => m.moonFace(420, data.current.moon)).then((f) => { face = f; });
    let figures: { stars: { x: number; y: number; r: number }[]; lines: [number, number][] }[] = [];
    if (kind === "constellations") void Promise.all([import("@/lib/constellations"), import("@hov/astro/zodiac")]).then(([m, z]) => { figures = z.SIGNS.map((s) => m.chart(s, 1, 1, 0.08) as unknown as (typeof figures)[number]).map((_, i) => { const q = m.chart(z.SIGNS[i]!, 1000, 1000, 80); return { lines: q.lines, stars: q.stars.map((x) => ({ x: x.x / 1000, y: x.y / 1000, r: x.r })) }; }); });
    // A star: a soft point with four thin rays when it is large. It has a dark edge on light pages, so it is seen on both.
    const star = (x: number, y: number, r: number, a: number, dark: boolean) => {
      g.globalAlpha = a; g.fillStyle = dark ? "#ffe9bd" : "#b8862f"; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
      if (r > 1.25) { g.globalAlpha = a * 0.7; g.beginPath(); const l = r * 4.6, k = r * 0.32; g.moveTo(x, y - l); g.lineTo(x + k, y - k); g.lineTo(x + l, y); g.lineTo(x + k, y + k); g.lineTo(x, y + l); g.lineTo(x - k, y + k); g.lineTo(x - l, y); g.lineTo(x - k, y - k); g.closePath(); g.fill(); }
    };
    const draw = (ms: number) => {
      if (stop) return;
      if (!calm) raf = requestAnimationFrame(draw);
      if (ms - last < 32 && !calm) return;
      last = ms;
      const t = ms / 1000, dark = document.documentElement.dataset.theme === "dark" || kind === "shooting";
      g.clearRect(0, 0, W, H);
      if (kind === "stars" || kind === "today" || kind === "shooting" || kind === "moon" || kind === "constellations") {
        const far = !FRONT.has(kind);
        for (const s of bits) star(((s.x + t * 0.0016 * s.s) % 1) * W, s.y * H, 0.5 + s.r * s.r * 1.6, (far ? 0.85 : 0.72) * (0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 * s.s + s.p))), dark && kind !== "shooting");
      }
      if (kind === "shooting") for (let i = 0; i < 2; i++) {
        // One every few seconds, each time from another place.
        const T = 5.5 + i * 2.7, n = Math.floor(t / T + i * 0.37), q = (t / T + i * 0.37) % 1, k = q * 5; if (k > 1) continue;
        const h = (z: number) => { const v = Math.sin(n * 91.7 + z * 47.3 + i * 13) * 43758.5; return v - Math.floor(v); }, x0 = h(1) * W * 0.9, y0 = h(2) * H * 0.42, L = Math.max(W, H) * 0.55, dx = 0.82, dy = 0.57, x = x0 + dx * L * k, y = y0 + dy * L * k, tail = 150 * Math.sin(k * 3.14) + 10;
        const f = g.createLinearGradient(x, y, x - dx * tail, y - dy * tail); f.addColorStop(0, "rgba(255,246,222,1)"); f.addColorStop(0.25, "rgba(226,180,92,.85)"); f.addColorStop(1, "rgba(226,180,92,0)");
        g.globalAlpha = Math.sin(k * 3.14); g.strokeStyle = f; g.lineWidth = 2.4; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx * tail, y - dy * tail); g.stroke(); star(x, y, 2.1, g.globalAlpha, true);
      }
      if (kind === "dust") for (const s of bits) { const x = ((s.x + Math.sin(t * 0.13 * s.s + s.p) * 0.05 + 1) % 1) * W, y = ((s.y - t * 0.011 * s.s) % 1 + 1) % 1 * H, r = 1 + s.r * 2; g.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 0.9 * s.s + s.p)); const f = g.createRadialGradient(x, y, 0, x, y, r * 2.4); f.addColorStop(0, "#fff0c4"); f.addColorStop(0.35, "#d9a441"); f.addColorStop(1, "rgba(217,164,65,0)"); g.fillStyle = f; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); }
      if (kind === "snow") for (const s of bits) { const x = ((s.x + Math.sin(t * 0.3 * s.s + s.p) * 0.03 + t * 0.004 + 1) % 1) * W, y = ((s.y + t * (0.025 + s.r * 0.035)) % 1) * H, r = 1.2 + s.r * 2.6; g.globalAlpha = 0.9; g.fillStyle = "#fff"; g.shadowColor = "rgba(70,90,130,.55)"; g.shadowBlur = 3; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.shadowBlur = 0; }
      if (kind === "petals") for (const s of bits) {
        const x = ((s.x + Math.sin(t * 0.35 * s.s + s.p) * 0.06 + 1) % 1) * W, y = (((s.y + t * (0.022 + s.r * 0.022)) % 1.1) - 0.05) * H, r = 7 + s.r * 7;
        g.save(); g.translate(x, y); g.rotate(t * 0.5 * s.s + s.p); g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 * s.s + s.p)));
        const f = g.createLinearGradient(0, -r, 0, r); f.addColorStop(0, "#fbdbe3"); f.addColorStop(1, s.w > 0.5 ? "#d9748f" : "#c65676"); g.globalAlpha = 0.82; g.fillStyle = f;
        g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.8, -r, 0, -r * 0.72); g.bezierCurveTo(r * 0.8, -r, r * 1.1, r * 0.2, 0, r); g.fill(); g.restore();
      }
      if (kind === "today" && data.current.planets?.length) {
        // The ecliptic as a gentle wave across the screen; each planet at its real longitude.
        const wave = (x: number) => H * 0.5 + Math.sin((x / W) * Math.PI * 2 + t * 0.03) * H * 0.2;
        g.globalAlpha = dark ? 0.5 : 0.55; g.strokeStyle = "#b8862f"; g.lineWidth = 1.2; g.setLineDash([2, 7]); g.beginPath(); for (let x = 0; x <= W; x += 12) { if (x) g.lineTo(x, wave(x)); else g.moveTo(x, wave(x)); } g.stroke(); g.setLineDash([]);
        g.textAlign = "center"; g.textBaseline = "middle"; g.font = "26px 'HOV Signs', 'Noto Sans Symbols', 'Segoe UI Symbol', 'Apple Symbols', serif";
        for (const p of data.current.planets) { const x = ((p.lon / 360 + t * 0.0015) % 1) * W, y = wave(x), v = p.body === "Venus"; const f = g.createRadialGradient(x, y, 0, x, y, 30); f.addColorStop(0, v ? "rgba(222,120,150,.6)" : "rgba(226,180,92,.5)"); f.addColorStop(1, "rgba(226,180,92,0)"); g.globalAlpha = 1; g.fillStyle = f; g.fillRect(x - 30, y - 30, 60, 60); g.globalAlpha = 0.95; g.fillStyle = v ? (dark ? "#ffc3d6" : "#a83a62") : dark ? "#ffe2a6" : "#8a6128"; g.fillText((GLYPH[p.body] ?? "•") + "\uFE0E", x, y); }
      }
      if (kind === "constellations" && figures.length) {
        // One figure at a time: it draws itself, stays, goes.
        const T = 13, n = Math.floor(t / T), q = (t % T) / T, fig = figures[n % figures.length]!, S = Math.min(W, H) * 0.78, ox = (W - S) * (0.15 + 0.7 * ((n * 0.618) % 1)), oy = (H - S) * (0.2 + 0.6 * ((n * 0.382) % 1)), a = Math.min(1, q * 9, (1 - q) * 7);
        g.strokeStyle = dark ? "#e9cf96" : "#a87d3c"; g.lineWidth = 1.4; g.globalAlpha = a * 0.75; const upTo = Math.min(1, q * 2.2) * fig.lines.length;
        fig.lines.forEach(([i, j], k) => { const m = Math.max(0, Math.min(1, upTo - k)); if (!m) return; const A = fig.stars[i]!, B = fig.stars[j]!; g.beginPath(); g.moveTo(ox + A.x * S, oy + A.y * S); g.lineTo(ox + (A.x + (B.x - A.x) * m) * S, oy + (A.y + (B.y - A.y) * m) * S); g.stroke(); });
        for (const s of fig.stars) star(ox + s.x * S, oy + s.y * S, 1.3 + s.r * 0.28, a, dark);
      }
      if (kind === "moon" && face) { const R = Math.min(W * 0.36, H * 0.24), x = W - R * 1.15 + Math.sin(t * 0.05) * 14, y = H * 0.4 + Math.cos(t * 0.04) * 18, f = g.createRadialGradient(x, y, R * 0.9, x, y, R * 1.7); f.addColorStop(0, dark ? "rgba(255,240,205,.34)" : "rgba(200,160,90,.34)"); f.addColorStop(1, "rgba(200,160,90,0)"); g.globalAlpha = 1; g.fillStyle = f; g.fillRect(x - R * 2, y - R * 2, R * 4, R * 4); g.globalAlpha = dark ? 0.9 : 0.62; g.drawImage(face, x - R, y - R, R * 2, R * 2); }
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !calm) raf = requestAnimationFrame(draw); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; cancelAnimationFrame(raf); removeEventListener("resize", size); document.removeEventListener("visibilitychange", vis); };
  }, [kind]);
  if (kind === "off") return null;
  if (kind === "aurora") return <div aria-hidden className="hov-skyveil">{["rgba(196,92,140,.34)", "rgba(96,140,190,.32)", "rgba(222,176,92,.34)"].map((v) => <i key={v} style={{ "--v": v } as CSSProperties} />)}</div>;
  return <canvas ref={cv} aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" style={{ zIndex: FRONT.has(kind) ? 30 : -1 }} />;
}
