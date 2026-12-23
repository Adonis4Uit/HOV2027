"use client";
import { useEffect } from "react";
import type { PointerFx } from "@/lib/page-fx";

/* ———————————————————— the mouse pointer (Admin › Theme Site › Effects) ———————————————————— */
const GOLD = "#C9A46A", DARK = "#141113";
const RAY = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, q = (r: number) => `${(16 + Math.cos(a) * r).toFixed(1)} ${(16 + Math.sin(a) * r).toFixed(1)}`; return `M${q(9.5)}L${q(14)}`; }).join("");
const SVG: Record<Exclude<PointerFx, "default" | "arrow">, (hover: boolean) => string> = {
  planet: (h) => `<circle cx="16" cy="16" r="${h ? 7.5 : 6}" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2"/><ellipse cx="16" cy="16" rx="${h ? 14 : 12}" ry="${h ? 4.5 : 3.6}" fill="none" stroke="${DARK}" stroke-width="2.6" transform="rotate(-20 16 16)"/><ellipse cx="16" cy="16" rx="${h ? 14 : 12}" ry="${h ? 4.5 : 3.6}" fill="none" stroke="${GOLD}" stroke-width="1.3" transform="rotate(-20 16 16)"/>`,
  star: (h) => `<path d="M16 ${h ? 1 : 3}L19 13L${h ? 31 : 29} 16L19 19L16 ${h ? 31 : 29}L13 19L${h ? 1 : 3} 16L13 13Z" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2" stroke-linejoin="round"/>`,
  venus: (h) => `<g fill="none" stroke-linecap="round"><g stroke="${DARK}" stroke-width="5"><circle cx="16" cy="12" r="${h ? 7.5 : 6.5}"/><path d="M16 19v10M11.5 25h9"/></g><g stroke="${GOLD}" stroke-width="2.4"><circle cx="16" cy="12" r="${h ? 7.5 : 6.5}"/><path d="M16 19v10M11.5 25h9"/></g></g>`,
  moon: (h) => `<path d="M${h ? 21 : 20} 4a12 12 0 1 0 0 24a9.5 9.5 0 0 1 0-24z" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2"/>`,
  sun: (h) => `<g stroke-linecap="round"><path d="${RAY}" stroke="${DARK}" stroke-width="3.6"/><path d="${RAY}" stroke="${GOLD}" stroke-width="1.8"/></g><circle cx="16" cy="16" r="${h ? 7.4 : 6.2}" fill="${GOLD}" stroke="${DARK}" stroke-width="1.2"/>`,
  heart: (h) => `<path transform="translate(16 16) scale(${h ? 1.15 : 1}) translate(-16 -16)" d="M16 27C6 19.5 4.5 14 6.5 10.3C8.7 6.4 14 7 16 11C18 7 23.3 6.4 25.5 10.3C27.5 14 26 19.5 16 27Z" fill="#D9587F" stroke="${DARK}" stroke-width="1.3"/>`,
  needle: (h) => `<path d="M8 8C14 ${h ? 26 : 22} 20 14 29 25" fill="none" stroke="${GOLD}" stroke-width="1.7"/><path d="M2 2L20.5 18.2A1.9 1.9 0 0 1 18.2 20.5Z" fill="#F4F1EA" stroke="${DARK}" stroke-width="1.1" stroke-linejoin="round"/>`,
  comet: (h) => `<path d="M12 12L30 27M11 15L23 30M15 11L31 21" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round" opacity=".85"/><path d="M9 ${h ? 0 : 1}L11.4 6.6L18 9L11.4 11.4L9 18L6.6 11.4L0 9L6.6 6.6Z" fill="#FFE9BD" stroke="${DARK}" stroke-width="1.1" stroke-linejoin="round"/>`,
};
const HOT: Partial<Record<PointerFx, string>> = { needle: "2 2", comet: "9 9" };
export const pointerSvg = (k: keyof typeof SVG, h = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${SVG[k](h)}</svg>`;
const url = (k: keyof typeof SVG, h: boolean) => `url("data:image/svg+xml,${encodeURIComponent(pointerSvg(k, h)).replace(/'/g, "%27")}") ${HOT[k] ?? "16 16"}`;

/** A custom mouse pointer for the site. Desktop with a mouse only; the site's own dot with a ring (MotionRoot) is off then. */
export function SitePointer({ kind }: { kind: PointerFx }) {
  if (kind === "default" || kind === "arrow") return null;
  const css = `@media (pointer:fine){html body,html body *{cursor:${url(kind, false)},auto}html body :is(a,button,label,summary,select,[role=button]),html body :is(a,button,label,summary,select,[role=button]) *{cursor:${url(kind, true)},pointer}html body :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea){cursor:text}}`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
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

/**
 * The same choice made while the page is being read, before anything is painted: without it the page came up light and
 * turned dark a moment later. Short formula for the Sun, enough to know if it is up.
 */
const NIGHT_JS = `(function(){try{if(localStorage.getItem("theme"))return;var Z=${JSON.stringify(TZ)},d=new Date(),p=Z[Intl.DateTimeFormat().resolvedOptions().timeZone]||[50,-d.getTimezoneOffset()/4],r=Math.PI/180,n=(d-Date.UTC(d.getUTCFullYear(),0,0))/864e5,dec=-23.44*Math.cos(r*360/365*(n+10)),B=r*360/365*(n-81),eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),h=(d.getUTCHours()*60+d.getUTCMinutes()+4*p[1]+eq)/4-180,e=Math.asin(Math.sin(p[0]*r)*Math.sin(dec*r)+Math.cos(p[0]*r)*Math.cos(dec*r)*Math.cos(h*r))/r;if(e<-0.83){var R=document.documentElement;R.dataset.nightWas=R.dataset.theme||"light";R.dataset.night="1";R.dataset.theme="dark";R.style.colorScheme="dark"}}catch(x){}})()`;
export function NightFirst() { return <script dangerouslySetInnerHTML={{ __html: NIGHT_JS }} />; }

/** After sunset in the visitor's city the site turns dark by itself, unless they chose a theme (Admin › HOV APP › Features). */
export function NightMode() {
  useEffect(() => {
    const root = document.documentElement;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [lat, lon] = TZ[tz] ?? [50, -new Date().getTimezoneOffset() / 4];
    let before: string | null = root.dataset.nightWas ?? null;
    const check = () => {
      let chosen: string | null = null;
      try { chosen = localStorage.getItem("theme"); } catch { /* storage blocked */ }
      if (chosen) { if (root.dataset.night) { delete root.dataset.night; } return; }
      const now = new Date();
      const s = sunTimes(now, lat, lon);
      const night = s ? now.getTime() > s.set || now.getTime() < s.rise : now.getMonth() > 8 || now.getMonth() < 3;
      if (night && (!root.dataset.night || root.dataset.theme !== "dark")) {
        if (!root.dataset.night) before = root.dataset.theme ?? "light";
        root.dataset.night = "1";
        root.dataset.theme = "dark";
        root.style.colorScheme = "dark";
      } else if (!night && root.dataset.night) {
        delete root.dataset.night;
        root.dataset.theme = before ?? "light";
        root.style.colorScheme = before ?? "light";
      }
    };
    // After the theme provider has written its own choice, still before the paint.
    queueMicrotask(check);
    const id = window.setInterval(check, 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);
  return null;
}
