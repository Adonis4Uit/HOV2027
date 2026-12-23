"use client";
// New idea I10 (23/12): the seal of an intention. The letters without repetitions are joined on a wheel, as the old seals were made.
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";

const RINGS = ["AEIOU", "BCDFGHJKLM", "NPQRSTVWXYZ"];
const place = (c: string): [number, number] | null => { for (let r = 0; r < 3; r++) { const i = RINGS[r]!.indexOf(c); if (i >= 0) { const a = (i / RINGS[r]!.length) * Math.PI * 2 - Math.PI / 2 + r * 0.3, R = [54, 100, 146][r]!; return [200 + Math.cos(a) * R, 200 + Math.sin(a) * R]; } } return null; };

export function SigilMaker() {
  const t = useTranslations("SigilMaker");
  const [text, setText] = useState(""), svg = useRef<SVGSVGElement>(null);
  const letters = useMemo(() => [...new Set([...text.normalize("NFD").replace(/ł/gi, "l").toUpperCase().replace(/[^A-Z]/g, "")])], [text]);
  const pts = letters.map(place).filter(Boolean) as [number, number][], path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(""), first = pts[0], last = pts[pts.length - 1], prev = pts[pts.length - 2];
  // The bar that closes the line, across its last stretch.
  const end = last && prev ? (() => { const dx = last[0] - prev[0], dy = last[1] - prev[1], n = Math.hypot(dx, dy) || 1; return `M${last[0] - (dy / n) * 13} ${last[1] + (dx / n) * 13}L${last[0] + (dy / n) * 13} ${last[1] - (dx / n) * 13}`; })() : "";
  const save = () => {
    const s = svg.current; if (!s) return;
    const c = document.createElement("canvas"); c.width = c.height = 1200; const im = new Image();
    im.onload = () => { c.getContext("2d")!.drawImage(im, 0, 0, 1200, 1200); const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "house-of-venus-seal.png"; a.click(); };
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(s).replace("<svg", '<svg width="1200" height="1200"'))}`;
  };
  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,420px)_minmax(0,1fr)] md:gap-16">
      <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label={t("title")} className="mx-auto block w-full max-w-[420px] rounded-[22px] shadow-[0_30px_60px_-24px_rgba(0,0,0,.55)]">
        <defs><radialGradient id="sg-b" cx=".5" cy=".42" r=".75"><stop offset="0" stopColor="#7A2338" /><stop offset=".6" stopColor="#3B0F20" /><stop offset="1" stopColor="#14060D" /></radialGradient><linearGradient id="sg-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF3CF" /><stop offset=".5" stopColor="#E2B466" /><stop offset="1" stopColor="#9A6A2C" /></linearGradient></defs>
        <rect width="400" height="400" fill="url(#sg-b)" />
        {[176, 170, 123, 77, 31].map((r, i) => <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="#E2B466" strokeWidth={i ? 0.7 : 2} opacity={i ? 0.35 : 0.9} />)}
        {RINGS.flatMap((l) => [...l]).map((c) => { const p = place(c)!, on = letters.includes(c); return <text key={c} x={p[0]} y={p[1] + 4.5} textAnchor="middle" fontSize="13" fontFamily="Georgia, serif" fill={on ? "#FFF3CF" : "#E2B466"} opacity={on ? 0.95 : 0.35}>{c}</text>; })}
        {path && <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={path} stroke="#FFD98A" strokeWidth="13" opacity=".16" /><path key={path} d={path} pathLength={1} stroke="url(#sg-g)" strokeWidth="4.5" strokeDasharray="1" className="motion-safe:[animation:hov-sigil_1.4s_ease-out_both]" />{end && <path d={end} stroke="url(#sg-g)" strokeWidth="4.5" />}{first && <circle cx={first[0]} cy={first[1]} r="8" fill="#3B0F20" stroke="url(#sg-g)" strokeWidth="4" />}</g>}
      </svg>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-md"><span className="block text-sm text-muted">{t("wish")}</span><input value={text} maxLength={60} placeholder={t("ph")} onChange={(e) => setText(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg placeholder:text-muted/60 focus:outline-none" /></label>
        {letters.length > 0 && <p className="mt-4 text-[15px] text-muted">{t("letters")} <span className="tracking-[0.2em] text-ink">{letters.join("")}</span></p>}
        <button type="button" disabled={pts.length < 2} onClick={save} className="mt-6 min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg disabled:opacity-40">{t("save")}</button>
        <p className="mt-3 text-[13px] text-muted">{t("private")}</p>
      </div>
    </div>
  );
}
