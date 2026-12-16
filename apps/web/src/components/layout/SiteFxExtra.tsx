"use client";
import { useEffect, useRef } from "react";
import type { SiteFx } from "@/lib/site-themes";

/* ———————————————————— the mouse pointer (Admin › Theme Site › Effects) ———————————————————— */
const GOLD = "#C9A46A", DARK = "#141113";
const SVG: Record<Exclude<SiteFx["pointer"], "default">, (hover: boolean) => string> = {
  planet: (h) => `<circle cx="16" cy="16" r="${h ? 7.5 : 6}" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2"/><ellipse cx="16" cy="16" rx="${h ? 14 : 12}" ry="${h ? 4.5 : 3.6}" fill="none" stroke="${DARK}" stroke-width="2.6" transform="rotate(-20 16 16)"/><ellipse cx="16" cy="16" rx="${h ? 14 : 12}" ry="${h ? 4.5 : 3.6}" fill="none" stroke="${GOLD}" stroke-width="1.3" transform="rotate(-20 16 16)"/>`,
  star: (h) => `<path d="M16 ${h ? 1 : 3}L19 13L${h ? 31 : 29} 16L19 19L16 ${h ? 31 : 29}L13 19L${h ? 1 : 3} 16L13 13Z" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2" stroke-linejoin="round"/>`,
  venus: (h) => `<g fill="none" stroke-linecap="round"><g stroke="${DARK}" stroke-width="5"><circle cx="16" cy="12" r="${h ? 7.5 : 6.5}"/><path d="M16 19v10M11.5 25h9"/></g><g stroke="${GOLD}" stroke-width="2.4"><circle cx="16" cy="12" r="${h ? 7.5 : 6.5}"/><path d="M16 19v10M11.5 25h9"/></g></g>`,
  moon: (h) => `<path d="M${h ? 21 : 20} 4a12 12 0 1 0 0 24a9.5 9.5 0 0 1 0-24z" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2"/>`,
};
const url = (k: keyof typeof SVG, h: boolean) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${SVG[k](h)}</svg>`)}") 16 16`;

/** A custom mouse pointer for the site (planet, star, Venus, Moon). Desktop with a mouse only. */
export function SitePointer({ kind }: { kind: SiteFx["pointer"] }) {
  if (kind === "default") return null;
  const css = `@media (pointer:fine){html,html body{cursor:${url(kind, false)},auto}html a,html button,html [role=button],html label,html summary,html select{cursor:${url(kind, true)},pointer}html input,html textarea{cursor:text}}`;
  return <style>{css}</style>;
}

/* ———————————————————— animated sky behind the site ———————————————————— */
const GLYPH: Record<string, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };

/** Stars (and, with «today», the planets where they really are) drifting slowly behind the pages. */
export function SkyBackdrop({ kind, planets }: { kind: SiteFx["sky"]; planets?: { body: string; lon: number }[] }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (kind === "off") return;
    const c = cv.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.3, p: Math.random() * 6.28, s: 0.4 + Math.random() }));
    const size = () => { W = window.innerWidth; H = window.innerHeight; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    window.addEventListener("resize", size);
    const draw = (ms: number) => {
      const t = ms / 1000;
      const dark = document.documentElement.dataset.theme === "dark";
      const ink = dark ? "237,230,218" : "60,40,52";
      g.clearRect(0, 0, W, H);
      for (const s of stars) {
        g.globalAlpha = (dark ? 0.55 : 0.22) * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.6 * s.s + s.p)));
        g.fillStyle = `rgb(${ink})`;
        g.beginPath();
        g.arc(((s.x + t * 0.002 * s.s) % 1) * W, s.y * H, s.r, 0, 6.29);
        g.fill();
      }
      if (kind === "today" && planets?.length) {
        // The ecliptic as a gentle wave across the screen; each planet at its real longitude.
        g.globalAlpha = dark ? 0.16 : 0.1;
        g.strokeStyle = GOLD;
        g.lineWidth = 1;
        g.beginPath();
        for (let x = 0; x <= W; x += 12) { const y = H * 0.5 + Math.sin((x / W) * Math.PI * 2 + t * 0.03) * H * 0.18; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
        g.font = "22px serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        for (const p of planets) {
          const x = ((p.lon / 360 + t * 0.0015) % 1) * W;
          const y = H * 0.5 + Math.sin((x / W) * Math.PI * 2 + t * 0.03) * H * 0.18;
          g.globalAlpha = dark ? 0.55 : 0.32;
          g.fillStyle = p.body === "Venus" ? "#E8B7C8" : GOLD;
          g.fillText(GLYPH[p.body] ?? "•", x, y);
        }
      }
      g.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else if (!still) raf = requestAnimationFrame(draw); };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); document.removeEventListener("visibilitychange", vis); };
  }, [kind, planets]);
  if (kind === "off") return null;
  return <canvas ref={cv} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}

/* ———————————————————— night mode after sunset ———————————————————— */
const TZ: Record<string, [number, number]> = {
  "Europe/Warsaw": [52.23, 21.01], "Europe/Rome": [41.9, 12.5], "Europe/London": [51.5, -0.13], "Europe/Berlin": [52.52, 13.4], "Europe/Paris": [48.86, 2.35],
  "Europe/Madrid": [40.4, -3.7], "Europe/Lisbon": [38.72, -9.14], "Europe/Dublin": [53.35, -6.26], "Europe/Amsterdam": [52.37, 4.9], "Europe/Brussels": [50.85, 4.35],
  "Europe/Vienna": [48.2, 16.37], "Europe/Prague": [50.08, 14.43], "Europe/Budapest": [47.5, 19.04], "Europe/Zurich": [47.37, 8.54], "Europe/Stockholm": [59.33, 18.07],
  "Europe/Oslo": [59.91, 10.75], "Europe/Copenhagen": [55.68, 12.57], "Europe/Helsinki": [60.17, 24.94], "Europe/Athens": [37.98, 23.73], "Europe/Istanbul": [41.01, 28.98],
  "Europe/Kyiv": [50.45, 30.52], "Europe/Kiev": [50.45, 30.52], "Europe/Vilnius": [54.69, 25.28], "Europe/Bucharest": [44.43, 26.1], "Europe/Moscow": [55.76, 37.62],
  "America/New_York": [40.7, -74], "America/Chicago": [41.88, -87.63], "America/Los_Angeles": [34.05, -118.24], "America/Toronto": [43.65, -79.38], "America/Sao_Paulo": [-23.55, -46.63],
  "America/Mexico_City": [19.43, -99.13], "Asia/Dubai": [25.2, 55.27], "Asia/Tokyo": [35.68, 139.69], "Australia/Sydney": [-33.87, 151.2],
};
const rad = Math.PI / 180;
/** Sunrise and sunset (the sunrise equation), as times. */
export function sunTimes(day: Date, lat: number, lon: number): { rise: number; set: number } | null {
  const jd = day.getTime() / 86_400_000 + 2440587.5;
  const n = Math.round(jd - 2451545 + 0.0008);
  const js = n - lon / 360;
  const M = (357.5291 + 0.98560028 * js) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const jt = 2451545 + js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const sd = Math.sin(L * rad) * Math.sin(23.4397 * rad);
  const cd = Math.cos(Math.asin(sd));
  const cw = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sd) / (Math.cos(lat * rad) * cd);
  if (cw > 1 || cw < -1) return null; // polar day or night
  const w = Math.acos(cw) / rad;
  const toMs = (j: number) => (j - 2440587.5) * 86_400_000;
  return { rise: toMs(jt - w / 360), set: toMs(jt + w / 360) };
}

/** After sunset in the visitor's city the site turns dark by itself, unless they chose a theme (Admin › HOV APP › Features). */
export function NightMode() {
  useEffect(() => {
    const root = document.documentElement;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [lat, lon] = TZ[tz] ?? [50, -new Date().getTimezoneOffset() / 4];
    let before: string | null = null;
    const check = () => {
      let chosen: string | null = null;
      try { chosen = localStorage.getItem("theme"); } catch { /* storage blocked */ }
      if (chosen) { if (root.dataset.night) { delete root.dataset.night; } return; }
      const now = new Date();
      const s = sunTimes(now, lat, lon);
      const night = s ? now.getTime() > s.set || now.getTime() < s.rise : now.getMonth() > 8 || now.getMonth() < 3;
      if (night && !root.dataset.night) {
        before = root.dataset.theme ?? "light";
        root.dataset.night = "1";
        root.dataset.theme = "dark";
        root.style.colorScheme = "dark";
      } else if (!night && root.dataset.night) {
        delete root.dataset.night;
        root.dataset.theme = before ?? "light";
        root.style.colorScheme = before ?? "light";
      }
    };
    const t0 = window.setTimeout(check, 120);
    const id = window.setInterval(check, 5 * 60_000);
    return () => { window.clearTimeout(t0); window.clearInterval(id); };
  }, []);
  return null;
}
