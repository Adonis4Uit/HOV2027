"use client";
// New idea I3 (22/12): a silver Moon to scratch with the finger; under it the card, the number and the colours of the day. The same for
// everybody, a new one every day, nothing is saved.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { planetMap } from "@/lib/light-img";
import { PLANET_MAPS } from "@/lib/stage3d";
import { dayNumber } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

export function ScratchMoon({ className }: { className?: string }) {
  const t = useTranslations("ScratchMoon");
  const { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const cv = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const k = now ? Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5) : 0, a = arcanum(((k * 7) % 22) + 1), n = now ? dayNumber(now) : 1;
  useEffect(() => {
    const c = cv.current;
    if (!c || open) return;
    const S = 640, x = c.getContext("2d", { willReadFrequently: true })!; c.width = c.height = S;
    // The silver: a sphere of light, seas and craters, always the same.
    let q = 11; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
    const g = x.createRadialGradient(S * 0.36, S * 0.32, 20, S / 2, S / 2, S * 0.52); g.addColorStop(0, "#F6F4EE"); g.addColorStop(0.5, "#CFCBC2"); g.addColorStop(1, "#7F7B78");
    x.fillStyle = g; x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, 7); x.fill(); x.save(); x.clip();
    for (let i = 0; i < 9; i++) { const cx = r() * S, cy = r() * S, R = 50 + r() * 90, s = x.createRadialGradient(cx, cy, 0, cx, cy, R); s.addColorStop(0, "rgba(96,92,96,.42)"); s.addColorStop(1, "rgba(96,92,96,0)"); x.fillStyle = s; x.fillRect(cx - R, cy - R, R * 2, R * 2); }
    for (let i = 0; i < 70; i++) { const cx = r() * S, cy = r() * S, R = 3 + Math.pow(r(), 3) * 34; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = "rgba(110,106,108,.28)"; x.fill(); x.lineWidth = Math.max(1, R * 0.16); x.strokeStyle = "rgba(255,255,255,.4)"; x.beginPath(); x.arc(cx, cy, R, 0.6, 3.2); x.stroke(); x.strokeStyle = "rgba(60,56,62,.35)"; x.beginPath(); x.arc(cx, cy, R, 3.7, 6.3); x.stroke(); }
    x.restore();
    // The real face of the Moon, in silver, takes the place of the drawn one as soon as it arrives (if nobody has begun to scratch).
    let steps = 0; const im = new Image(); im.crossOrigin = "anonymous";
    im.onload = () => { if (steps) return; const M = document.createElement("canvas"); M.width = 1024; M.height = 512; const m = M.getContext("2d", { willReadFrequently: true })!; m.drawImage(im, 0, 0, 1024, 512); let src: Uint8ClampedArray; try { src = m.getImageData(0, 0, 1024, 512).data; } catch { return; }
      const out = x.createImageData(S, S), H = S / 2; for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { const u = (px + 0.5 - H) / H, v = (H - py - 0.5) / H, rr = u * u + v * v; if (rr > 1) continue; const z = Math.sqrt(1 - rr), k = (Math.min(511, Math.floor((0.5 - Math.asin(v) / Math.PI) * 512)) * 1024 + (Math.floor((0.5 + Math.atan2(u, z) / 6.28318) * 1024) & 1023)) * 4, l = 0.5 + 0.62 * Math.max(0, u * -0.42 + v * 0.5 + z * 0.76), g = Math.min(255, 28 + src[k]! * 1.24 * l), i = (py * S + px) * 4; out.data[i] = g * 0.985; out.data[i + 1] = g * 0.99; out.data[i + 2] = Math.min(255, g * 1.04 + 4); out.data[i + 3] = Math.min(255, (1 - Math.sqrt(rr)) * H * 160); }
      x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, S, S); x.putImageData(out, 0, 0); x.globalCompositeOperation = "destination-out"; };
    im.src = planetMap(`${PLANET_MAPS}moon.jpg`);
    x.globalCompositeOperation = "destination-out"; x.lineCap = x.lineJoin = "round"; x.lineWidth = 78;
    let from: [number, number] | null = null;
    const at = (e: PointerEvent): [number, number] => { const b = c.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * S, ((e.clientY - b.top) / b.height) * S]; };
    const rub = (p: [number, number]) => { x.beginPath(); x.moveTo(...(from ?? p)); x.lineTo(p[0] + 0.1, p[1]); x.stroke(); from = p; if (++steps % 9 === 0) { const d = x.getImageData(0, 0, S, S).data; let gone = 0, all = 0; for (let i = 3; i < d.length; i += 4 * 97) { all++; if (d[i]! < 90) gone++; } if ((gone / all - 0.215) / 0.785 > 0.42) setOpen(true); } };
    const down = (e: PointerEvent) => { c.setPointerCapture(e.pointerId); from = null; rub(at(e)); }, move = (e: PointerEvent) => { if (from) rub(at(e)); }, up = () => { from = null; };
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    return () => { im.onload = null; c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up); };
  }, [open, now]);
  return (
    <div className={cn("overflow-hidden rounded-[22px] bg-[radial-gradient(80%_70%_at_50%_30%,#251a3a,#0B0812)] px-5 py-9 text-center text-[#EDE6DA] md:px-10 md:py-12", className)}>
      <p className="text-[13px] text-[#E3BE74]">{t("kicker")}</p>
      <h2 className="mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] leading-none">{t("title")}</h2>
      <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-white/70">{open ? t("after") : t("lead")}</p>
      <div className="relative mx-auto mt-7 aspect-square w-full max-w-[340px] overflow-hidden rounded-full shadow-[0_0_90px_-10px_rgba(230,225,210,.4)]">
        <div aria-live="polite" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_30%,#3a2440,#160d1d)] px-10" aria-hidden={!open}>
          {now && <>
            <p className="font-display text-[26px] leading-tight text-[#F0D79A]"><CardName t={a.full[lang]} /></p>
            <p className="text-[14px] leading-snug text-white/85">{a.keywords[lang].join(" · ")}</p>
            <span className="mt-1 flex overflow-hidden rounded-full ring-1 ring-white/25">{a.palette.map((p) => <span key={p} className="h-6 w-9" style={{ background: p }} />)}</span>
            <p className="text-[14px] text-white/70">{t("number", { n })}</p>
          </>}
        </div>
        <canvas ref={cv} aria-hidden className={cn("absolute inset-0 h-full w-full cursor-grab touch-none transition-opacity duration-1000", open && "pointer-events-none opacity-0")} />
      </div>
      {open ? <p className="mx-auto mt-7 max-w-lg animate-[hov-fade-in_.8s_both] text-[16px] leading-relaxed">{a.style[lang]}</p>
        : <button type="button" onClick={() => setOpen(true)} className="mt-6 min-h-11 text-[14px] text-white/65 underline decoration-white/25 underline-offset-4 hover:text-white">{t("skip")}</button>}
    </div>
  );
}
