"use client";
// New idea I2 (23/12): your name as a constellation. The letters choose the places, the vowels shine more; the picture can be kept.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";

type Star = { x: number; y: number; r: number; c: string };
const W = 1080, H = 1350;
/** A star for every letter, always the same for the same name: they go from left to right with the height of the letter. */
function sky(name: string): Star[] {
  const l = [...name.normalize("NFD").replace(/[^\p{L}]/gu, "").replace(/ł/gi, "l").toUpperCase()].slice(0, 16), k = l.length;
  return l.map((c, i) => { const v = Math.max(0, Math.min(25, c.charCodeAt(0) - 65)), a = Math.sin((v + 1) * 12.9898 + i * 78.233) * 43758.5453, f = a - Math.floor(a); return { x: k === 1 ? 0.5 : 0.13 + (i / (k - 1)) * 0.74 + (f - 0.5) * (0.5 / k), y: 0.2 + ((v * 7) % 26) / 26 * 0.42 + (f - 0.5) * 0.06, r: "AEIOUY".includes(c) ? 1.5 : 1, c }; });
}

export function NameStars() {
  const t = useTranslations("NameStars");
  const fmt = useFormatter();
  const birth = useBirth();
  const [name, setName] = useState("");
  const cv = useRef<HTMLCanvasElement>(null), face = useRef<HTMLSpanElement>(null), draw = useRef<((p: number) => void) | null>(null);
  const pts = sky(name), key = pts.map((p) => p.c).join("");
  useEffect(() => {
    const c = cv.current, x = c?.getContext("2d");
    if (!c || !x) return;
    const shown = name.trim() || "Venus", s = sky(shown), serif = face.current ? getComputedStyle(face.current).fontFamily : "serif", still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = (p: number) => {
      const g = x.createRadialGradient(W * 0.5, H * 0.35, 60, W * 0.5, H * 0.4, H * 0.8); g.addColorStop(0, "#3A2350"); g.addColorStop(0.55, "#170E24"); g.addColorStop(1, "#07050C"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      let q = 7; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 420; i++) { x.globalAlpha = 0.12 + rnd() * 0.55; x.fillStyle = rnd() > 0.8 ? "#FFE3B0" : "#E8E6FF"; x.beginPath(); x.arc(rnd() * W, rnd() * H, 0.6 + rnd() * 1.8, 0, 7); x.fill(); } x.globalAlpha = 1;
      const P = s.map((o) => [o.x * W, o.y * H] as const), at = p * Math.max(1, s.length - 1);
      x.strokeStyle = "rgba(233,201,135,.75)"; x.lineWidth = 3; x.lineCap = "round"; x.beginPath();
      P.forEach(([a, b], i) => { if (!i) return x.moveTo(a, b); const f = Math.max(0, Math.min(1, at - i + 1)); if (f > 0) { const [u, v] = P[i - 1]!; x.lineTo(u + (a - u) * f, v + (b - v) * f); } }); x.stroke();
      s.forEach((o, i) => { const f = Math.max(0, Math.min(1, at - i + 1.6)); if (!f) return; const [a, b] = P[i]!, r = 11 * o.r * f, h = x.createRadialGradient(a, b, 0, a, b, r * 6); h.addColorStop(0, "rgba(255,240,205,.95)"); h.addColorStop(0.2, "rgba(255,214,140,.45)"); h.addColorStop(1, "rgba(255,200,110,0)"); x.fillStyle = h; x.beginPath(); x.arc(a, b, r * 6, 0, 7); x.fill();
        x.fillStyle = "#FFF9EA"; x.beginPath(); for (let k = 0; k < 8; k++) { const w = (k * Math.PI) / 4, d = k % 2 ? r * 0.42 : r * 1.7; x.lineTo(a + Math.cos(w) * d, b + Math.sin(w) * d); } x.closePath(); x.fill(); x.globalAlpha = f * 0.8; x.fillStyle = "#E9C987"; x.font = `400 30px ${serif}`; x.textAlign = "center"; x.fillText(o.c, a, b + r * 1.7 + 40); x.globalAlpha = 1; });
      x.textAlign = "center"; x.fillStyle = "#FFF3D8"; let z = 96; do { x.font = `400 ${z}px ${serif}`; z -= 4; } while (x.measureText(shown).width > W - 160 && z > 30); x.fillText(shown, W / 2, H - 210);
      x.fillStyle = "#C9A46A"; x.font = `400 32px ${serif}`; x.fillText(birth.date && name ? fmt.dateTime(new Date(`${birth.date}T12:00:00Z`), { dateStyle: "long" }) : t("sub"), W / 2, H - 150); x.font = `400 24px ${serif}`; x.fillText("House of Venus", W / 2, H - 70);
    };
    draw.current = paint;
    if (still || !s.length) { paint(1); return; }
    let id = 0; const t0 = performance.now(), run = (n: number) => { const p = Math.min(1, (n - t0) / 1700); paint(1 - (1 - p) ** 2); if (p < 1) id = requestAnimationFrame(run); };
    id = requestAnimationFrame(run); return () => cancelAnimationFrame(id);
  }, [key, name, birth.date, fmt, t]);
  const save = () => { draw.current?.(1); const a = document.createElement("a"); a.href = cv.current!.toDataURL("image/jpeg", 0.93); a.download = "house-of-venus-stars.jpg"; a.click(); };
  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,420px)] md:gap-16">
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-sm"><span className="block text-sm text-muted">{t("name")}</span><input value={name} maxLength={24} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-xl focus:outline-none" /></label>
        <button type="button" disabled={!pts.length} onClick={save} className="mt-6 min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg disabled:opacity-40">{t("save")}</button>
        <span ref={face} aria-hidden className="absolute font-display opacity-0">A</span>
      </div>
      <canvas ref={cv} width={W} height={H} role="img" aria-label={name ? t("alt", { name }) : t("title")} className="mx-auto block w-full max-w-[420px] rounded-[22px] shadow-[0_30px_60px_-24px_rgba(0,0,0,.55)]" />
    </div>
  );
}
